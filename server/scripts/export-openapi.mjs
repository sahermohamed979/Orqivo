import fs from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { AppModule } from '../dist/app.module.js';
import { createOpenApiDocument } from '../dist/config/openapi.setup.js';

async function exportOpenApi() {
  process.env.NODE_ENV ??= 'test';
  const app = await NestFactory.create(AppModule, new FastifyAdapter(), {
    logger: false,
  });

  try {
    await app.init();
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
