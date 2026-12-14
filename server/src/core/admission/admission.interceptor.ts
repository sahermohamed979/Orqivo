import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { finalize, type Observable } from 'rxjs';
import { AdmissionService } from './admission.service.js';

import { BoundedTokenBucketLimiter } from './token-bucket.limiter.js';

const PROBE_PATHS = new Set(['/health', '/health/live', '/health/ready']);

@Injectable()
export class AdmissionInterceptor implements NestInterceptor {
  private readonly probes = new BoundedTokenBucketLimiter({
    capacity: 2,
    refillPerSecond: 2,
    maxKeys: PROBE_PATHS.size,
    ttlMs: 60_000,
  });

  constructor(private readonly admissionService: AdmissionService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const reply = context.switchToHttp().getResponse<FastifyReply>();
    reply.header('Cache-Control', 'private, no-store');
    const rawUrl = request.url.split('?')[0] ?? '/';

    // Keep liveness/readiness isolated and bounded (stack/34, stack/39)
    if (PROBE_PATHS.has(rawUrl)) {
      const probe = this.probes.consume(rawUrl);
      if (!probe.allowed) {
        reply.header('Retry-After', String(probe.retryAfterSeconds));
        throw new HttpException(
          { error: 'rate_limit', retryAfterSeconds: probe.retryAfterSeconds },
          429,
        );
      }
      return next.handle();
    }

    const clientKey = request.ip || 'unknown';
    const decision = this.admissionService.tryAdmit({
      key: clientKey,
      cost: 1,
      priority: 'standard',
    });

    if (!decision.allowed) {
      reply.header('Retry-After', String(decision.retryAfterSeconds));
      throw new HttpException(
        {
          error: decision.reason,
          retryAfterSeconds: decision.retryAfterSeconds,
          pressureState: decision.pressureState,
        },
        decision.statusCode,
      );
    }

    return next.handle().pipe(finalize(() => decision.release()));
  }
}
