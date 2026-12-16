import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { FastifyRequest } from 'fastify';
import { fromEvent, takeUntil, type Observable } from 'rxjs';
import { AdmissionService } from './admission.service.js';
import { BoundedTokenBucketLimiter } from './token-bucket.limiter.js';

const PROBES = new Set(['/health', '/health/live', '/health/ready']);
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const signals = new WeakMap<object, AbortSignal>();

// Pass this signal to outbound I/O. Unsubscribing from an Observable alone
// does not cancel an underlying Promise or database operation.
export function requestSignal(
  request: Pick<FastifyRequest, 'raw'>,
): AbortSignal {
  const signal = signals.get(request.raw);
  if (!signal) throw new Error('Request lifecycle unavailable');
  return signal;
}

export function installAdmission(
  app: NestFastifyApplication,
  deadlineMs: number,
): void {
  const admission = app.get(AdmissionService);
  const probes = new BoundedTokenBucketLimiter({
    capacity: 2,
    refillPerSecond: 2,
    maxKeys: PROBES.size + 1,
    ttlMs: 60000,
  });

  // Covers direct Fastify routes, body parsing, Nest handlers and response delivery.
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onRequest', (request, reply, done) => {
      const path = request.routeOptions.url ?? '';
      const probe = request.method === 'GET' && PROBES.has(path);
      // Keep the Docker probe bounded even if external clients consume
      // the public liveness bucket. Forwarded headers cannot claim this slot.
      const localLiveness =
        path === '/health/live' &&
        LOOPBACK.has(request.raw.socket.remoteAddress ?? '');
      const decision = probe
        ? probes.consume(localLiveness ? 'local-liveness' : path)
        : admission.tryAdmit({ key: request.ip });
      const reject = (statusCode: number, retry: number, code: string) => {
        void reply
          .header('Retry-After', String(retry))
          .code(statusCode)
          .send({
            error: {
              code,
              statusCode,
              requestId: request.id,
              timestamp: new Date().toISOString(),
              message:
                statusCode === 429
                  ? 'Rate limit exceeded'
                  : 'Service unavailable',
            },
          });
      };
      if (!decision.allowed) {
        const status = 'statusCode' in decision ? decision.statusCode : 429;
        reject(
          status,
          decision.retryAfterSeconds,
          status === 429 ? 'RATE_LIMIT_EXCEEDED' : 'SERVICE_UNAVAILABLE',
        );
        return;
      }
      const controller = new AbortController();
      signals.set(request.raw, controller.signal);
      let finished = false;
      const release = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        request.raw.removeListener('aborted', cancel);
        reply.raw.removeListener('finish', release);
        reply.raw.removeListener('close', cancel);
        if ('release' in decision) decision.release();
      };
      const cancel = () => {
        if (finished) return;
        release();
        controller.abort();
      };
      const timer = setTimeout(() => {
        if (finished) return;
        if (!reply.sent && !reply.raw.headersSent && !reply.raw.destroyed) {
          if (!request.raw.complete) void reply.header('Connection', 'close');
          reject(503, 1, 'REQUEST_TIMEOUT');
        } else if (!reply.raw.writableEnded) {
          reply.raw.destroy();
        }
        cancel();
      }, deadlineMs);
      timer.unref();
      request.raw.once('aborted', cancel);
      reply.raw.once('finish', release);
      reply.raw.once('close', cancel);
      done();
    });
}

@Injectable()
export class AdmissionInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const signal = requestSignal(request);
    signal.throwIfAborted();
    return next.handle().pipe(takeUntil(fromEvent(signal, 'abort')));
  }
}
