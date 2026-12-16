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
    if (reply.sent || reply.raw?.destroyed || reply.raw?.headersSent) return;
    const requestId = resolveRequestId(request.id);
    reply.header('x-request-id', requestId);
    reply.header('Cache-Control', 'private, no-store');
    const http = exception instanceof HttpException;
    const raw = http ? exception.getResponse() : undefined;
    const native = !http && isRecord(exception) ? exception : undefined;
    const status = http
      ? exception.getStatus()
      : native?.code === 'FST_ERR_CTP_BODY_TOO_LARGE'
        ? 413
        : typeof native?.statusCode === 'number' &&
            Number.isInteger(native.statusCode) &&
            native.statusCode >= 400 &&
            native.statusCode < 500
          ? native.statusCode
          : 500;
    const restricted = ['production', 'staging'].includes(
      this.appConfig.get('NODE_ENV'),
    );
    if (
      status === 503 &&
      isRecord(raw) &&
      (raw.status === 'draining' || raw.status === 'unhealthy')
    ) {
      void reply.header('Retry-After', '1').status(503).send({
        status: raw.status,
        service: 'server',
        timestamp: new Date().toISOString(),
      });
      return;
    }
    if (status >= 500) this.logger.error('Request failed [' + requestId + ']');
    const validation =
      status === 400 && isRecord(raw) && raw.code === 'VALIDATION_ERROR';
    const code = validation ? 'VALIDATION_ERROR' : statusToErrorCode(status);
    const message = validation
      ? 'Request validation failed'
      : status === 413
        ? 'Request payload exceeds allowed size limit'
        : status === 503
          ? 'Service unavailable'
          : status >= 500
            ? 'Internal server error'
            : status === 404
              ? 'Not found'
              : 'Request rejected';
    void reply.status(status).send({
      error: {
        code,
        message,
        statusCode: status,
        requestId,
        timestamp: new Date().toISOString(),
        ...(!restricted &&
        validation &&
        isRecord(raw) &&
        Array.isArray(raw.issues)
          ? { details: { issues: raw.issues } }
          : {}),
      },
    });
  }
}
