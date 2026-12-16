import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';
import { ApiErrorEnvelopeDto } from '../common/types/api-response.type.js';

const SWAGGER_HTML = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Synvora API — Swagger UI</title>
<link rel="stylesheet" href="/api-docs/swagger-ui.css"></head>
<body><div id="swagger-ui"></div>
<script src="/api-docs/swagger-ui-bundle.js"></script>
<script src="/api-docs/init.js"></script></body></html>`;

// Scalar renders a fixed inline initializer from our static options. Only
// allow its exact bytes, never an arbitrary inline or external script.
function docsPolicy(html: string): string {
  const hashes = Array.from(
    html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),
  )
    .map((match) => match[1])
    .filter(Boolean)
    .map(
      (body) =>
        "'sha256-" + createHash('sha256').update(body).digest('base64') + "'",
    );
  return [
    "default-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    ["script-src 'self'", ...hashes].join(' '),
    "style-src 'self' 'unsafe-inline'",
    "connect-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "worker-src 'self' blob:",
  ].join('; ');
}

export function createOpenApiDocument(
  app: NestFastifyApplication,
): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Synvora API')
    .setDescription(
      'V2.2 Phase 01 Foundation API contract (NestJS + Fastify). Live payments and deferred Close features remain disabled.',
    )
    .setVersion('0.1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'Token',
        description: 'Scoped agent or OAuth bearer token (Phase 02+)',
      },
      'bearerAuth',
    )
    .addCookieAuth('better-auth.session_token', {
      type: 'apiKey',
      in: 'cookie',
      description: 'Opaque Better Auth HTTP-only session cookie (Phase 02+)',
    })
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [ApiErrorEnvelopeDto],
  });
  for (const route of Object.values(document.paths)) {
    if (!route.get) continue;
    for (const [code, description] of [
      ['429', 'Rate limit exceeded'],
      ['503', 'Service unavailable'],
    ] as const) {
      const responses = route.get.responses;
      const error = { $ref: '#/components/schemas/ApiErrorEnvelopeDto' };
      const schema =
        code === '503' && route === document.paths['/health/ready']
          ? {
              oneOf: [
                error,
                { $ref: '#/components/schemas/ReadinessResponseDto' },
              ],
            }
          : error;
      responses[code] = {
        description,
        headers: {
          'Retry-After': {
            description: 'Retry delay in seconds',
            schema: { type: 'integer', minimum: 1 },
          },
        },
        content: { 'application/json': { schema } },
      };
    }
  }
  return document;
}

export async function setupApiDocs(
  app: NestFastifyApplication,
  enabled: boolean,
): Promise<void> {
  if (!enabled) return;
  const document = createOpenApiDocument(app);
  const fastify = app.getHttpAdapter().getInstance();
  fastify.addHook('onSend', async (request, reply, payload) => {
    const path = request.routeOptions.url ?? '';
    if (
      path === '/openapi.json' ||
      /^\/(api-docs|reference)(\/|$)/.test(path)
    ) {
      void reply.header('X-Robots-Tag', 'noindex, nofollow');
      if (
        typeof payload === 'string' &&
        String(reply.getHeader('content-type')).startsWith('text/html')
      ) {
        void reply.header('Content-Security-Policy', docsPolicy(payload));
      }
    }
    return payload;
  });
  fastify.get('/openapi.json', async () => document);
  fastify.get('/api-docs', async (_, reply) =>
    reply.type('text/html; charset=utf-8').send(SWAGGER_HTML),
  );

  const resolveSwagger = createRequire(
    import.meta.resolve('@nestjs/swagger'),
  ).resolve;
  for (const file of ['swagger-ui.css', 'swagger-ui-bundle.js']) {
    const content = readFileSync(resolveSwagger('swagger-ui-dist/' + file));
    fastify.get('/api-docs/' + file, async (_, reply) =>
      reply
        .type(file.endsWith('.css') ? 'text/css' : 'application/javascript')
        .send(content),
    );
  }
  fastify.get('/api-docs/init.js', async (_, reply) =>
    reply
      .type('application/javascript')
      .send(
        "SwaggerUIBundle({url:'/openapi.json',dom_id:'#swagger-ui',validatorUrl:null,presets:[SwaggerUIBundle.presets.apis]});",
      ),
  );
  const { default: scalar } = await import('@scalar/fastify-api-reference');
  const options: Parameters<typeof scalar>[1] = {
    routePrefix: '/reference',
    configuration: {
      url: '/openapi.json',
      pageTitle: 'Synvora API — Reference',
      withDefaultFonts: false,
      telemetry: false,
      hideClientButton: true,
    },
  };
  // Same patch-version split as Helmet between Nest and the app's Fastify types.
  const plugin = scalar as unknown as Parameters<
    NestFastifyApplication['register']
  >[0];
  await app.register(plugin, options);
}
