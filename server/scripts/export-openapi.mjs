import fs from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter } from '@nestjs/platform-fastify';

import { createOpenApiDocument } from '../dist/config/openapi.setup.js';

async function exportOpenApi() {
  // Metadata export must never connect to a developer's database or telemetry.
  process.env.NODE_ENV = 'test';
  process.env.CORS_ORIGIN = 'http://localhost:3000';
  process.env.DATABASE_REQUIRED = 'false';
  for (const key of ['DATABASE_URL','DIRECT_URL','OBSERVE_APP_KEY','OBSERVE_APP_SECRET']) delete process.env[key];
  const { AppModule } = await import('../dist/app.module.js');
  const app = await NestFactory.create(AppModule, new FastifyAdapter(), {
    logger: false,
  });

  try {

    const document = createOpenApiDocument(app);
    const docsDir = path.resolve(import.meta.dirname, '..', 'docs');
    fs.mkdirSync(docsDir, { recursive: true });
    const outPath = path.join(docsDir, 'openapi.json');
    fs.writeFileSync(outPath, JSON.stringify(document, null, 2) + '\n', 'utf8');
  } finally {
    await app.close();
  }
}

await exportOpenApi();
