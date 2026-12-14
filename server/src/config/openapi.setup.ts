import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';
import { ApiErrorEnvelopeDto } from '../common/types/api-response.type.js';

const SWAGGER_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>AI Agents Workspace API — Swagger UI</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/openapi.json',
        dom_id: '#swagger-ui',
        presets: [SwaggerUIBundle.presets.apis],
      });
    </script>
  </body>
</html>
`;

const SCALAR_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>AI Agents Workspace API — Reference</title>
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>
`;

const DOCS_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; img-src 'self' data:; font-src 'self' https://cdn.jsdelivr.net data:; connect-src 'self'";

export function createOpenApiDocument(
  app: NestFastifyApplication,
): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('AI Agents Workspace API')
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

  return SwaggerModule.createDocument(app, config, {
    extraModels: [ApiErrorEnvelopeDto],
  });
}

export function setupApiDocs(
  app: NestFastifyApplication,
  enabled: boolean,
): void {
  if (!enabled) {
    return;
  }

  const document = createOpenApiDocument(app);
  const fastify = app.getHttpAdapter().getInstance();

  fastify.get('/openapi.json', async (_request, reply) => {
    void reply.header('Cache-Control', 'private, no-store');
    void reply.header('X-Robots-Tag', 'noindex, nofollow');
    return document;
  });

  fastify.get('/api-docs', async (_request, reply) => {
    void reply.header('Content-Security-Policy', DOCS_CSP);
    void reply.header('Cache-Control', 'private, no-store');
    void reply.header('X-Robots-Tag', 'noindex, nofollow');
    return reply.type('text/html; charset=utf-8').send(SWAGGER_HTML);
  });

  fastify.get('/reference', async (_request, reply) => {
    void reply.header('Content-Security-Policy', DOCS_CSP);
    void reply.header('Cache-Control', 'private, no-store');
    void reply.header('X-Robots-Tag', 'noindex, nofollow');
    return reply.type('text/html; charset=utf-8').send(SCALAR_HTML);
  });
}
