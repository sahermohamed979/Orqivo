import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Params } from 'nestjs-pino';
import type { EnvConfig } from '../../config/env.schema.js';

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function resolveRequestId(
  headerValue: string | string[] | undefined,
): string {
  const candidate = typeof headerValue === 'string' ? headerValue : undefined;
  if (candidate && REQUEST_ID_PATTERN.test(candidate)) {
    return candidate;
  }
  return randomUUID();
}

export function createPinoHttpOptions(
  config: Pick<EnvConfig, 'LOG_LEVEL' | 'SLOW_REQUEST_MS'>,
): Params {
  return {
    pinoHttp: {
      level: config.LOG_LEVEL,
      genReqId: (req: IncomingMessage, res: ServerResponse): string => {
        const existingId = req.id;
        const requestId =
          typeof existingId === 'string' && REQUEST_ID_PATTERN.test(existingId)
            ? existingId
            : resolveRequestId(req.headers['x-request-id']);
        if (!res.headersSent) {
          res.setHeader('x-request-id', requestId);
        }
        return requestId;
      },
      redact: {
        paths: [
          'req.headers',
          'req.body',
          'req.query',
          'res.headers',
          ...[
            'authorization',
            'password',
            'token',
            'secret',
            'apiKey',
            'accessToken',
            'refreshToken',
            'prompt',
            'content',
            'message',
            'messages',
            'email',
            'phone',
            'cookie',
            'body',
            'session',
            'databaseUrl',
            'stack',
          ].flatMap((key) => [key, '*.' + key, '*.*.' + key]),
          'req.headers.authorization',
          'req.headers.cookie',
          'req.headers["x-api-key"]',
          'res.headers["set-cookie"]',
        ],
        censor: '[REDACTED]',
      },
      customLogLevel: (
        _req: IncomingMessage,
        res: ServerResponse,
        err?: Error,
      ) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      customProps: (
        _req: IncomingMessage,
        res: ServerResponse & { elapsedTime?: number },
      ) => {
        const durationMs =
          typeof res.elapsedTime === 'number'
            ? Math.round(res.elapsedTime)
            : undefined;
        const isSlow =
          durationMs !== undefined && durationMs >= config.SLOW_REQUEST_MS;
        return isSlow ? { slowRequest: true, durationMs } : {};
      },
      serializers: {
        req: (req: IncomingMessage & { raw?: IncomingMessage }) => ({
          id: req.id,
          method: req.method,
        }),
        err: () => ({ type: 'RequestError' }),
        res: (res: ServerResponse) => ({
          statusCode: res.statusCode,
        }),
      },
      autoLogging: {
        ignore: (req: IncomingMessage) => {
          const path = (req.url ?? '/').split('?')[0];
          return path === '/health' || path === '/health/live';
        },
      },
    },
  };
}
