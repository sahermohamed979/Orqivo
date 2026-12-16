import { NestFactory } from '@nestjs/core';

// Local verification never uses an account or a developer's .env.
export async function localApi({ docs = false, timeout = 15000 } = {}) {
  Object.assign(process.env, {
    NODE_ENV: 'test', HOST: '127.0.0.1', TRUST_PROXY: 'false',
    API_DOCS_ENABLED: String(docs), HTTP_TIMEOUT_MS: String(timeout),
    LOG_LEVEL: 'silent', DATABASE_REQUIRED: 'false', OTEL_ENABLED: 'false',
    MAX_HTTP_RPS: '50', MAX_IN_FLIGHT_HTTP: '25', CORS_ORIGIN: 'http://localhost:3000',
  });
  for (const key of ['DATABASE_URL', 'DIRECT_URL', 'OBSERVE_APP_KEY', 'OBSERVE_APP_SECRET']) delete process.env[key];
  const { AppModule } = await import('../dist/app.module.js');
  const { validateEnv } = await import('../dist/config/env.schema.js');
  const { createFastifyAdapter, configureApp } = await import('../dist/bootstrap.js');
  const app = await NestFactory.create(AppModule, createFastifyAdapter(validateEnv(process.env)), {logger: false, abortOnError: false});
  await configureApp(app);
  return app;
}
