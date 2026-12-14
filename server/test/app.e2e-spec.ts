import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { type NestFastifyApplication } from '@nestjs/platform-fastify';
import { vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { configureApp, createFastifyAdapter } from './../src/bootstrap.js';
import { validateEnv } from './../src/config/env.schema.js';
import { AdmissionService } from '../src/core/admission/admission.service.js';

describe('AppController (e2e)', () => {
  let app: NestFastifyApplication;

  async function createTestApp(
    envOverrides: Record<string, string> = {},
  ): Promise<NestFastifyApplication> {
    const env = validateEnv({
      NODE_ENV: 'test',
      CORS_ORIGIN: 'http://localhost:3000',
      API_DOCS_ENABLED: 'true',
      ...envOverrides,
    });

    const moduleBuilder = Test.createTestingModule({
      imports: [AppModule],
    });

    if (Object.keys(envOverrides).length > 0) {
      moduleBuilder.overrideProvider(ConfigService).useValue({
        get: (key: keyof typeof env) => env[key],
      });
    }

    const moduleFixture: TestingModule = await moduleBuilder.compile();
    const instance = moduleFixture.createNestApplication<NestFastifyApplication>(
      createFastifyAdapter(env),
    );
    await configureApp(instance);
    await instance.init();
    await instance.getHttpAdapter().getInstance().ready();
    return instance;
  }

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('/ (GET)', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/',
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toBe('Hello World!');
  });

  it('attaches Helmet security headers and x-request-id correlation', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health/live',
      headers: { 'x-request-id': 'trace-check-01' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['x-request-id']).toBe('trace-check-01');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['referrer-policy']).toBe('no-referrer');
    expect(response.headers['cache-control']).toBe('private, no-store');
  });

  it('enforces explicit CORS allowlist and rejects disallowed origins', async () => {
    const allowed = await app.inject({
      method: 'GET',
      url: '/api/v1/plans',
      headers: { origin: 'http://localhost:3000' },
    });
    expect(allowed.statusCode).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );

    const disallowed = await app.inject({
      method: 'GET',
      url: '/api/v1/plans',
      headers: { origin: 'https://evil.example' },
    });
    expect(disallowed.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects oversized payloads with 413 PAYLOAD_TOO_LARGE', async () => {
    await app.close();
    app = await createTestApp({ HTTP_BODY_LIMIT_BYTES: '1024' });

    const oversizedPayload = JSON.stringify({ data: 'x'.repeat(2048) });
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/plans',
      headers: { 'content-type': 'application/json' },
      payload: oversizedPayload,
    });

    expect(response.statusCode).toBe(413);
    expect(response.json()).toMatchObject({
      error: { code: 'PAYLOAD_TOO_LARGE', statusCode: 413 },
    });
  });

  it('/health and /health/live (GET) return liveness even while draining', async () => {
    app.get(AdmissionService).startDraining();

    for (const path of ['/health', '/health/live']) {
      const response = await app.inject({ method: 'GET', url: path });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        status: 'ok',
        service: 'server',
      });
    }
  });

  it('shares a 50-token burst across IPs and refills after the retry window', async () => {
    const start = Date.now();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(start);
    try {
      const request = (id: number) =>
        app.inject({
          method: 'GET',
          url: '/api/v1/plans',
          remoteAddress: '192.0.2.' + id,
        });
      for (let id = 1; id <= 50; id++) {
        expect((await request(id)).statusCode).toBe(200);
      }
      const limited = await request(51);
      expect(limited.statusCode).toBe(429);
      expect(limited.headers['retry-after']).toBe('1');
      expect(limited.headers['cache-control']).toBe('private, no-store');
      clock.mockReturnValue(start + 1000);
      expect((await request(51)).statusCode).toBe(200);
    } finally {
      clock.mockRestore();
    }
  });

  it('isolates probe budgets and returns 503 while draining', async () => {
    app.get(AdmissionService).startDraining();
    const denied = await app.inject({ method: 'GET', url: '/api/v1/plans' });
    expect(denied.statusCode).toBe(503);
    expect(denied.headers['retry-after']).toBeDefined();
    const ready = await app.inject({ method: 'GET', url: '/health/ready' });
    expect(ready.statusCode).toBe(503);
    expect(ready.json().status).toBe('draining');
    const probes = await Promise.all(
      [1, 2, 3].map((id) =>
        app.inject({ method: 'GET', url: '/health?id=' + id }),
      ),
    );
    expect(probes.map((probe) => probe.statusCode)).toEqual([200, 200, 429]);
    expect(probes[2]?.headers['retry-after']).toBe('1');
  });

  it('/health/ready (GET) returns readiness, db status, and admission metrics', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health/ready',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{
      status: string;
      dependencies: { database: { status: string } };
      admission: { maxInFlight: number; pressure: { state: string } };
    }>();
    expect(body.status).toBe('ready');
    expect(body.dependencies.database.status).toBe('not_configured');
    expect(body.admission.maxInFlight).toBe(25);
    expect(body.admission.pressure.state).toBe('NORMAL');
  });

  it('/api/v1/plans (GET) returns versioned Free/Pro/Business plans with live payments disabled', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/plans',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json<{
      livePaymentsEnabled: boolean;
      globalSafetyLimits: {
        maxConcurrentTasks: number;
        liveStorageBudgetMiB: number;
      };
      plans: Array<{
        planCode: string;
        version: number;
        pricingStatus: string;
      }>;
    }>();
    expect(body.livePaymentsEnabled).toBe(false);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(body.globalSafetyLimits.maxConcurrentTasks).toBe(2);
    expect(body.globalSafetyLimits.liveStorageBudgetMiB).toBe(5722);
    expect(body.plans.map((p) => p.planCode)).toEqual([
      'free',
      'pro',
      'business',
    ]);
    expect(body.plans.every((p) => p.pricingStatus === 'unfinalized')).toBe(
      true,
    );
  });

  it('serves /openapi.json, /api-docs, and /reference when API_DOCS_ENABLED=true', async () => {
    const openapi = await app.inject({ method: 'GET', url: '/openapi.json' });
    expect(openapi.statusCode).toBe(200);
    expect(openapi.json().openapi).toBe('3.0.0');

    const swagger = await app.inject({ method: 'GET', url: '/api-docs' });
    expect(swagger.statusCode).toBe(200);
    expect(swagger.body).toContain('SwaggerUIBundle');

    const scalar = await app.inject({ method: 'GET', url: '/reference' });
    expect(scalar.statusCode).toBe(200);
    expect(scalar.body).toContain('@scalar/api-reference');
  });

  it('disables /openapi.json, /api-docs, and /reference when API_DOCS_ENABLED=false', async () => {
    await app.close();
    app = await createTestApp({ API_DOCS_ENABLED: 'false' });

    for (const path of ['/openapi.json', '/api-docs', '/reference']) {
      const res = await app.inject({ method: 'GET', url: path });
      expect(res.statusCode).toBe(404);
    }
  });
});
