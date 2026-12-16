import { Controller, Get, Post, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { vi } from 'vitest';
import { Test } from '@nestjs/testing';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { FastifyRequest } from 'fastify';
import { setTimeout as delay } from 'node:timers/promises';
import { AppModule } from '../src/app.module.js';
import { configureApp, createFastifyAdapter } from '../src/bootstrap.js';
import { validateEnv } from '../src/config/env.schema.js';
import { requestSignal } from '../src/core/admission/admission.interceptor.js';
import { AdmissionService } from '../src/core/admission/admission.service.js';

// The controllable routes only exist inside this test module.
@Controller('fixture')
class LifecycleFixture {
  running = 0;
  aborted = 0;

  @Get('pending')
  async wait(@Req() request: FastifyRequest) {
    const signal = requestSignal(request);
    this.running++;
    try {
      await delay(5000, undefined, { signal });
    } finally {
      this.running--;
      if (signal.aborted) this.aborted++;
    }
    return 'finished';
  }

  @Get('error')
  fail(): never {
    throw new Error('sensitive diagnostic');
  }

  @Post('complete')
  async complete(@Req() request: FastifyRequest) {
    await delay(10, undefined, { signal: requestSignal(request) });
    return 'done';
  }
}

describe('HTTP request lifetime', () => {
  let app: NestFastifyApplication;
  let fixture: LifecycleFixture;
  let admission: AdmissionService;
  let base: string;

  beforeEach(async () => {
    const env = validateEnv({
      NODE_ENV: 'test',
      HTTP_TIMEOUT_MS: 1000,
      MAX_IN_FLIGHT_HTTP: 1,
      API_DOCS_ENABLED: 'false',
    });
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [LifecycleFixture],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: (key: keyof typeof env) => env[key] })
      .compile();
    app = module.createNestApplication<NestFastifyApplication>(
      createFastifyAdapter(env),
    );
    await configureApp(app);
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
    fixture = app.get(LifecycleFixture);
    admission = app.get(AdmissionService);
  });
  afterEach(async () => {
    await app.close();
  });

  it('releases on normal POST, parser rejection and handler failure without leaking diagnostics', async () => {
    const ok = await app.inject({
      method: 'POST',
      url: '/fixture/complete',
      payload: { ok: true },
    });
    expect(ok.body).toBe('done');
    const bad = await app.inject({
      method: 'POST',
      url: '/fixture/complete',
      headers: { 'content-type': 'application/json' },
      payload: '{"bad":',
    });
    expect(bad.statusCode).toBe(400);
    const fail = await app.inject({ method: 'GET', url: '/fixture/error' });
    expect(fail.statusCode).toBe(500);
    expect(fail.body).not.toContain('sensitive diagnostic');
    expect(admission.getMetrics().inFlight).toBe(0);
  });

  it('bounds active work, isolates probes, cancels on deadline and recovers', async () => {
    const pending = fetch(base + '/fixture/pending');
    await vi.waitFor(() => expect(fixture.running).toBe(1), { interval: 5 });
    const denied = await app.inject({ method: 'GET', url: '/' });
    expect(denied.statusCode).toBe(503);
    expect(denied.headers['retry-after']).toBe('1');
    expect(
      (await app.inject({ method: 'GET', url: '/health/live' })).statusCode,
    ).toBe(200);
    const timeout = await pending;
    expect(timeout.status).toBe(503);
    expect(timeout.headers.get('Retry-After')).toBe('1');
    expect(await timeout.json()).toMatchObject({
      error: { code: 'REQUEST_TIMEOUT' },
    });
    await vi.waitFor(() => expect(fixture.aborted).toBe(1));
    expect(fixture.running).toBe(0);
    expect(admission.getMetrics().inFlight).toBe(0);
    expect((await app.inject({ method: 'GET', url: '/' })).statusCode).toBe(
      200,
    );
  });

  it('propagates client disconnect to running I/O and returns its permit exactly once', async () => {
    const client = new AbortController();
    const pending = fetch(base + '/fixture/pending', { signal: client.signal });
    await vi.waitFor(() => expect(fixture.running).toBe(1), { interval: 5 });
    client.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    await vi.waitFor(() => expect(fixture.aborted).toBe(1));
    expect(fixture.running).toBe(0);
    expect(admission.getMetrics().inFlight).toBe(0);
    expect((await app.inject({ method: 'GET', url: '/' })).statusCode).toBe(
      200,
    );
  });
});
