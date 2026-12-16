import { ConfigService } from '@nestjs/config';
import { validateEnv, type EnvConfig } from '../../config/env.schema.js';
import { AdmissionService, apiMemoryPressure } from './admission.service.js';
import { PressureMonitor } from './pressure-monitor.js';
import { BoundedTokenBucketLimiter } from './token-bucket.limiter.js';

function createMockConfig(
  overrides: Partial<EnvConfig> = {},
): ConfigService<EnvConfig, true> {
  const defaults = validateEnv({ NODE_ENV: 'test', ...overrides });
  return {
    get: (key: keyof EnvConfig) => defaults[key],
  } as ConfigService<EnvConfig, true>;
}

describe('API memory pressure', () => {
  const mib = 1024 * 1024;
  it('keeps the API within its share on a large host or with no detected limit', () => {
    expect(apiMemoryPressure(450 * mib, 8192 * mib, 0.1)).toBe(0.75);
    expect(apiMemoryPressure(450 * mib, 0, 0.1)).toBe(0.75);
  });
  it('respects tighter cgroups and still sheds when the host is under pressure', () => {
    expect(apiMemoryPressure(300 * mib, 320 * mib, 0.2)).toBe(0.9375);
    expect(apiMemoryPressure(50 * mib, 600 * mib, 0.92)).toBe(0.92);
    expect(apiMemoryPressure(700 * mib, 600 * mib, 0.1)).toBe(1);
  });
});

describe('BoundedTokenBucketLimiter', () => {
  it('enforces capacity and returns retryAfterSeconds when exhausted', () => {
    let nowMs = 1000;
    const limiter = new BoundedTokenBucketLimiter({
      capacity: 2,
      refillPerSecond: 1,
      maxKeys: 10,
      ttlMs: 5000,
      now: () => nowMs,
    });

    expect(limiter.consume('tenant-a').allowed).toBe(true);
    expect(limiter.consume('tenant-a').allowed).toBe(true);

    const denied = limiter.consume('tenant-a');
    expect(denied.allowed).toBe(false);
    expect(denied.saturated).toBe(false);
    expect(denied.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    nowMs += 1500;
    expect(limiter.consume('tenant-a').allowed).toBe(true);
  });

  it('caps key count and evicts expired entries before rejecting', () => {
    let nowMs = 1000;
    const limiter = new BoundedTokenBucketLimiter({
      capacity: 5,
      refillPerSecond: 1,
      maxKeys: 2,
      ttlMs: 1000,
      now: () => nowMs,
    });

    expect(limiter.consume('a').allowed).toBe(true);
    expect(limiter.consume('b').allowed).toBe(true);

    const saturated = limiter.consume('c');
    expect(saturated.allowed).toBe(false);
    expect(saturated.saturated).toBe(true);

    nowMs += 2000;
    expect(limiter.consume('c').allowed).toBe(true);
    expect(limiter.size()).toBe(1);
  });
});

describe('PressureMonitor', () => {
  it('transitions through NORMAL -> ELEVATED -> OVERLOAD -> CRITICAL with hysteresis', () => {
    const monitor = new PressureMonitor({
      elevatedMemoryRatio: 0.7,
      overloadMemoryRatio: 0.8,
      criticalMemoryRatio: 0.9,
      hysteresisMargin: 0.05,
    });

    expect(monitor.evaluate(0.4, 0.2).state).toBe('NORMAL');
    expect(monitor.evaluate(0.72, 0.2).state).toBe('ELEVATED');
    expect(monitor.evaluate(0.82, 0.2).state).toBe('OVERLOAD');
    expect(monitor.evaluate(0.92, 0.2).state).toBe('CRITICAL');
    // Stays CRITICAL inside hysteresis band (0.87 >= 0.85)
    expect(monitor.evaluate(0.87, 0.2).state).toBe('CRITICAL');
    // Drops once below hysteresis band
    expect(monitor.evaluate(0.82, 0.2).state).toBe('OVERLOAD');
    expect(monitor.evaluate(0.5, 0.1).state).toBe('NORMAL');
  });
});

describe('AdmissionService', () => {
  it('shares the rate budget across callers even when they release their slots', () => {
    const service = new AdmissionService(createMockConfig({ MAX_HTTP_RPS: 2 }));
    for (const key of ['ip-1', 'ip-2']) {
      const decision = service.tryAdmit({ key });
      expect(decision.allowed).toBe(true);
      if (decision.allowed) decision.release();
    }
    expect(service.tryAdmit({ key: 'ip-3' })).toMatchObject({
      allowed: false,
      statusCode: 429,
      reason: 'rate_limit',
      retryAfterSeconds: 1,
    });
  });

  it('enforces global in-flight limit and releases slots idempotently', () => {
    const service = new AdmissionService(
      createMockConfig({ MAX_IN_FLIGHT_HTTP: 1, MAX_HTTP_RPS: 10 }),
    );

    const first = service.tryAdmit({ key: 'client-1' });
    expect(first.allowed).toBe(true);

    const second = service.tryAdmit({ key: 'client-2' });
    expect(second.allowed).toBe(false);
    if (!second.allowed) {
      expect(second.statusCode).toBe(503);
      expect(second.reason).toBe('in_flight_limit');
    }

    if (first.allowed) {
      first.release();
      first.release(); // idempotent release
    }

    const third = service.tryAdmit({ key: 'client-2' });
    expect(third.allowed).toBe(true);
    if (third.allowed) {
      third.release();
    }
    expect(service.getMetrics().inFlight).toBe(0);
  });

  it('returns 429 on token exhaustion and 503 when draining', () => {
    const service = new AdmissionService(
      createMockConfig({ MAX_IN_FLIGHT_HTTP: 10, MAX_HTTP_RPS: 1 }),
    );

    const first = service.tryAdmit({ key: 'ip-1' });
    expect(first.allowed).toBe(true);
    if (first.allowed) first.release();

    const rateLimited = service.tryAdmit({ key: 'ip-1' });
    expect(rateLimited.allowed).toBe(false);
    if (!rateLimited.allowed) {
      expect(rateLimited.statusCode).toBe(429);
      expect(rateLimited.reason).toBe('rate_limit');
    }

    service.startDraining();
    const draining = service.tryAdmit({ key: 'ip-2' });
    expect(draining.allowed).toBe(false);
    if (!draining.allowed) {
      expect(draining.statusCode).toBe(503);
    }
  });
});
