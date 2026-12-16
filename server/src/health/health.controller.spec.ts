import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { AppConfigService } from '../config/app-config.service.js';
import type { EnvConfig } from '../config/env.schema.js';
import { AdmissionService } from '../core/admission/admission.service.js';
import {
  PrismaService,
  type DatabaseHealthStatus,
} from '../infrastructure/database/prisma.service.js';
import { HealthController } from './health.controller.js';

function createMockConfig(
  overrides: Partial<EnvConfig> = {},
): ConfigService<EnvConfig, true> {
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
    HEALTH_CHECK_TIMEOUT_MS: 2000,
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
  return {
    get: (key: keyof EnvConfig) => defaults[key],
  } as ConfigService<EnvConfig, true>;
}

describe('HealthController', () => {
  let controller: HealthController;
  let admissionService: AdmissionService;
  let dbStatus: DatabaseHealthStatus;
  let appConfig: AppConfigService;

  beforeEach(async () => {
    dbStatus = { status: 'not_configured' };
    const configService = createMockConfig();
    appConfig = new AppConfigService(configService);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: AppConfigService,
          useValue: appConfig,
        },
        {
          provide: AdmissionService,
          useFactory: () => new AdmissionService(configService),
        },
        {
          provide: PrismaService,
          useValue: {
            checkHealth: vi.fn(async () => dbStatus),
          },
        },
      ],
    }).compile();

    controller = moduleFixture.get<HealthController>(HealthController);
    admissionService = moduleFixture.get<AdmissionService>(AdmissionService);
  });

  it('returns an ok liveness payload on /health and /health/live', () => {
    for (const result of [controller.getHealth(), controller.getLiveness()]) {
      expect(result.status).toBe('ok');
      expect(result.service).toBe('server');
      expect(typeof result.timestamp).toBe('string');
      expect(result.uptimeSeconds).toBeGreaterThanOrEqual(0);
    }
  });

  it('returns ready when db is optional and not configured', async () => {
    const result = await controller.getReadiness();
    expect(result.status).toBe('ready');
    expect(result.dependencies?.database).toEqual({ status: 'not_configured' });
  });

  it('throws 503 when database check fails', async () => {
    dbStatus = { status: 'down', latencyMs: 50 };
    await expect(controller.getReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('fails production readiness when the database is missing even if optional was requested', async () => {
    vi.spyOn(appConfig, 'isProduction').mockReturnValue(true);
    await expect(controller.getReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('omits internal database and pressure details from production success responses', async () => {
    vi.spyOn(appConfig, 'isProduction').mockReturnValue(true);
    dbStatus = { status: 'up', latencyMs: 1 };
    const payload = await controller.getReadiness();
    expect(payload.status).toBe('ready');
    expect(payload).not.toHaveProperty('admission');
    expect(payload).not.toHaveProperty('dependencies');
  });

  it('does not check external dependencies while draining', async () => {
    const checkHealth = vi.fn();
    const probe = new HealthController(
      admissionService,
      { checkHealth } as unknown as PrismaService,
      appConfig,
    );
    admissionService.startDraining();
    expect(probe.getLiveness().status).toBe('ok');
    await expect(probe.getReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(checkHealth).not.toHaveBeenCalled();
  });

  it('throws 503 when draining even if liveness stays 200', async () => {
    admissionService.startDraining();
    expect(controller.getLiveness().status).toBe('ok');
    await expect(controller.getReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
