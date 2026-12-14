import { ConfigService } from '@nestjs/config';
import { AppConfigService } from '../../config/app-config.service.js';
import type { EnvConfig } from '../../config/env.schema.js';
import { PrismaService } from './prisma.service.js';

function makeAppConfig(overrides: Partial<EnvConfig> = {}): AppConfigService {
  const defaults: EnvConfig = {
    NODE_ENV: 'test',
    PORT: 4000,
    HOST: '127.0.0.1',
    CORS_ORIGIN: 'http://localhost:3000',
    TRUST_PROXY: 'false',
    LOG_LEVEL: 'silent',
    SLOW_REQUEST_MS: 1000,
    API_DOCS_ENABLED: true,
    MAX_HTTP_RPS: 50,
    MAX_IN_FLIGHT_HTTP: 25,
    HTTP_BODY_LIMIT_BYTES: 1024 * 1024,
    HTTP_TIMEOUT_MS: 15000,
    SHUTDOWN_TIMEOUT_MS: 15000,
    HEALTH_CHECK_TIMEOUT_MS: 200,
    RATE_LIMIT_MAX_KEYS: 10000,
    GLOBAL_MAX_CONCURRENT_TASKS: 2,
    GLOBAL_LIVE_STORAGE_BUDGET_MIB: 5722,
    DATABASE_REQUIRED: false,
    DB_POOL_MAX: 3,
    DB_CONNECTION_TIMEOUT_MS: 5000,
    DB_IDLE_TIMEOUT_MS: 10000,
    DB_STATEMENT_TIMEOUT_MS: 10000,
    OTEL_ENABLED: false,
    OTEL_SERVICE_NAME: 'ai-workspace-server',
    ORACLE_ENABLED: false,
    KAFKA_ENABLED: false,
    LIVE_PAYMENTS_ENABLED: false,
    ...overrides,
  };
  const config = {
    get: (key: keyof EnvConfig) => defaults[key],
  } as ConfigService<EnvConfig, true>;
  return new AppConfigService(config);
}

describe('PrismaService lifecycle', () => {
  it('reports not_configured and throws on getClient when DATABASE_URL is absent', async () => {
    const prisma = new PrismaService(makeAppConfig());

    expect(prisma.isConfigured()).toBe(false);
    await expect(prisma.onModuleInit()).resolves.toBeUndefined();
    expect(await prisma.checkHealth()).toEqual({ status: 'not_configured' });
    expect(() => prisma.getClient()).toThrow('Database is not configured');
    await expect(prisma.onModuleDestroy()).resolves.toBeUndefined();
  });

  it('returns down with bounded timeout when a configured DB query stalls or fails', async () => {
    const prisma = new PrismaService(
      makeAppConfig({
        DATABASE_URL: 'postgresql://user:pass@127.0.0.1:59999/nonexistent',
        HEALTH_CHECK_TIMEOUT_MS: 100,
      }),
    );

    const status = await prisma.checkHealth(100);
    expect(status.status).toBe('down');
    await prisma.onModuleDestroy();
  });
});
