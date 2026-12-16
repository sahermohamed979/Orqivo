import { installAdmission } from './core/admission/admission.interceptor.js';
import helmet from '@fastify/helmet';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import type { IncomingMessage } from 'node:http';
import { Logger as PinoNestLogger } from 'nestjs-pino';
import { AppConfigService } from './config/app-config.service.js';
import {
  parseCorsOrigins,
  parseTrustProxy,
  type EnvConfig,
} from './config/env.schema.js';
import { setupApiDocs } from './config/openapi.setup.js';
import { resolveRequestId } from './infrastructure/logger/logger.config.js';

export function createFastifyAdapter(env: EnvConfig): FastifyAdapter {
  return new FastifyAdapter({
    bodyLimit: env.HTTP_BODY_LIMIT_BYTES,
    requestTimeout: env.HTTP_TIMEOUT_MS,
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
    requestIdHeader: false,
    genReqId: (req: IncomingMessage) =>
      resolveRequestId(req.headers['x-request-id']),
  });
}

export async function configureApp(app: NestFastifyApplication): Promise<void> {
  app.useLogger(app.get(PinoNestLogger));

  const appConfig = app.get(AppConfigService);
  const fastify = app.getHttpAdapter().getInstance();

  // pnpm resolves @fastify/helmet against fastify@5.12.8 while @nestjs/platform-fastify
  // resolves fastify@5.12.9; align to NestFastifyApplication['register'] plugin signature.
  const helmetPlugin = helmet as unknown as Parameters<
    NestFastifyApplication['register']
  >[0];
  await app.register(helmetPlugin, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
      },
    },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
  });

  installAdmission(app, appConfig.get('HTTP_TIMEOUT_MS'));

  fastify.addHook('onSend', async (request, reply, payload) => {
    if (!reply.hasHeader('x-request-id') && typeof request.id === 'string') {
      void reply.header('x-request-id', request.id);
    }
    if (!reply.hasHeader('cache-control')) {
      void reply.header('Cache-Control', 'private, no-store');
    }
    return payload;
  });

  const allowedOrigins = new Set(
    parseCorsOrigins(appConfig.get('CORS_ORIGIN')),
  );

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      callback(null, allowedOrigins.has(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await setupApiDocs(app, appConfig.isApiDocsEnabled());
}
