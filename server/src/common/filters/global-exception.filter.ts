import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppConfigService } from '../../config/app-config.service.js';
import { resolveRequestId } from '../../infrastructure/logger/logger.config.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function statusToErrorCode(statusCode: number): string {
  switch (statusCode) {
    case HttpStatus.BAD_REQUEST:
      return 'BAD_REQUEST';
    case HttpStatus.UNAUTHORIZED:
      return 'UNAUTHORIZED';
    case HttpStatus.FORBIDDEN:
      return 'FORBIDDEN';
    case HttpStatus.NOT_FOUND:
      return 'NOT_FOUND';
    case HttpStatus.PAYLOAD_TOO_LARGE:
      return 'PAYLOAD_TOO_LARGE';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'RATE_LIMIT_EXCEEDED';
    case HttpStatus.SERVICE_UNAVAILABLE:
      return 'SERVICE_UNAVAILABLE';
    default:
      return statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'HTTP_ERROR';
  }
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly appConfig: AppConfigService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      throw exception;
    }

    const ctx = host.switchToHttp();
    const request = ctx.getRequest<FastifyRequest>();
    const reply = ctx.getResponse<FastifyReply>();
    const requestId =
      typeof request.id === 'string' && request.id.length > 0
        ? request.id
        : resolveRequestId(request.headers['x-request-id']);

    if (!reply.hasHeader('x-request-id')) {
      reply.header('x-request-id', requestId);
    }
    if (!reply.hasHeader('cache-control')) {
      reply.header('Cache-Control', 'private, no-store');
    }

    // Fastify native body-limit / parser errors carry statusCode and code
    if (!(exception instanceof HttpException) && isRecord(exception)) {
      const fastifyStatus =
        typeof exception['statusCode'] === 'number'
          ? exception['statusCode']
          : undefined;
      const fastifyCode =
        typeof exception['code'] === 'string' ? exception['code'] : undefined;

      if (
        fastifyCode === 'FST_ERR_CTP_BODY_TOO_LARGE' ||
        fastifyStatus === HttpStatus.PAYLOAD_TOO_LARGE
      ) {
        void reply.status(HttpStatus.PAYLOAD_TOO_LARGE).send({
          error: {
            code: 'PAYLOAD_TOO_LARGE',
            message: 'Request payload exceeds allowed size limit',
            statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
            requestId,
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      if (fastifyStatus !== undefined && fastifyStatus >= 400 && fastifyStatus < 500) {
        void reply.status(fastifyStatus).send({
          error: {
            code: statusToErrorCode(fastifyStatus),
            message:
              typeof exception['message'] === 'string'
                ? exception['message']
                : 'Bad request',
            statusCode: fastifyStatus,
            requestId,
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const rawResponse = exception.getResponse();

      // Preserve protocol-specific payloads (e.g. readiness 503 snapshot, admission 429/503)
      if (isRecord(rawResponse) && this.isProtocolPayload(rawResponse)) {
        void reply.status(statusCode).send(rawResponse);
        return;
      }

      const code =
        isRecord(rawResponse) && typeof rawResponse['code'] === 'string'
          ? rawResponse['code']
          : statusToErrorCode(statusCode);

      const message = this.extractHttpMessage(rawResponse, exception.message);
      const details =
        isRecord(rawResponse) && Array.isArray(rawResponse['issues'])
          ? { issues: rawResponse['issues'] }
          : undefined;

      void reply.status(statusCode).send({
        error: {
          code,
          message,
          statusCode,
          requestId,
          timestamp: new Date().toISOString(),
          ...(details ? { details } : {}),
        },
      });
      return;
    }

    const isRestrictedEnv =
      this.appConfig.get('NODE_ENV') === 'production' ||
      this.appConfig.get('NODE_ENV') === 'staging';

    const errorMessage =
      exception instanceof Error ? exception.message : 'Unexpected server error';

    this.logger.error(
      `Unhandled error [${requestId}]: ${errorMessage}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    void reply.status(HttpStatus.INTERNAL_SERVER_ERROR).send({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: isRestrictedEnv ? 'Internal server error' : errorMessage,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        requestId,
        timestamp: new Date().toISOString(),
      },
    });
  }

  private isProtocolPayload(payload: Record<string, unknown>): boolean {
    if (
      payload['status'] === 'draining' ||
      payload['status'] === 'degraded' ||
      payload['status'] === 'unhealthy'
    ) {
      return true;
    }
    if (
      typeof payload['error'] === 'string' &&
      typeof payload['retryAfterSeconds'] === 'number'
    ) {
      return true;
    }
    return false;
  }

  private extractHttpMessage(
    rawResponse: string | object,
    fallback: string,
  ): string {
    if (typeof rawResponse === 'string') {
      return rawResponse;
    }
    if (isRecord(rawResponse)) {
      const msg = rawResponse['message'];
      if (typeof msg === 'string') return msg;
      if (Array.isArray(msg) && msg.length > 0) {
        return msg.map((item) => String(item)).join('; ');
      }
    }
    return fallback;
  }
}
