import {
  parseCorsOrigins,
  parseTrustProxy,
  validateEnv,
} from './env.schema.js';

describe('single-node launch profile and environment validation', () => {
  it('keeps the live storage ceiling inside the decimal 6 GB budget', () => {
    const config = validateEnv({});
    expect(config).toMatchObject({
      NODE_ENV: 'development',
      LOG_LEVEL: 'debug',
      API_DOCS_ENABLED: true,
      MAX_HTTP_RPS: 50,
      MAX_IN_FLIGHT_HTTP: 25,
      GLOBAL_MAX_CONCURRENT_TASKS: 2,
      GLOBAL_LIVE_STORAGE_BUDGET_MIB: 5722,
      DB_POOL_MAX: 3,
      LIVE_PAYMENTS_ENABLED: false,
      ORACLE_ENABLED: false,
      KAFKA_ENABLED: false,
      OTEL_ENABLED: false,
    });
    expect(config.GLOBAL_LIVE_STORAGE_BUDGET_MIB * 2 ** 20).toBeLessThanOrEqual(
      6_000_000_000,
    );
    expect(validateEnv({ MAX_HTTP_RPS: '10' }).MAX_HTTP_RPS).toBe(10);
  });

  it.each([
    ['MAX_HTTP_RPS', 100],
    ['MAX_IN_FLIGHT_HTTP', 50],
    ['GLOBAL_MAX_CONCURRENT_TASKS', 3],
    ['GLOBAL_LIVE_STORAGE_BUDGET_MIB', 6144],
    ['DB_POOL_MAX', 6],
  ] as const)('rejects the old or oversized %s ceiling', (name, value) => {
    expect(() => validateEnv({ [name]: String(value) })).toThrow(name);
  });

  it('defaults API_DOCS_ENABLED=false and LOG_LEVEL=info in production', () => {
    const prod = validateEnv({
      NODE_ENV: 'production',
      CORS_ORIGIN: 'https://app.example.com',
    });
    expect(prod.API_DOCS_ENABLED).toBe(false);
    expect(prod.LOG_LEVEL).toBe('info');
  });

  it('fails fast in production on wildcard CORS or missing required DB/OTEL', () => {
    expect(() =>
      validateEnv({ NODE_ENV: 'production', CORS_ORIGIN: '*' }),
    ).toThrow('CORS_ORIGIN');

    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        CORS_ORIGIN: 'https://app.example.com',
        DATABASE_REQUIRED: 'true',
      }),
    ).toThrow('DATABASE_URL');

    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        CORS_ORIGIN: 'https://app.example.com',
        OTEL_ENABLED: 'true',
      }),
    ).toThrow('OTEL_EXPORTER_OTLP_ENDPOINT');
  });

  it('parses CORS origins and TRUST_PROXY safely', () => {
    expect(parseCorsOrigins(' https://a.test , https://b.test ')).toEqual([
      'https://a.test',
      'https://b.test',
    ]);
    expect(parseTrustProxy('false')).toBe(false);
    expect(parseTrustProxy('true')).toBe(true);
    expect(parseTrustProxy('1')).toBe('1');
    expect(parseTrustProxy('10.0.0.1, 172.16.0.0/12')).toEqual([
      '10.0.0.1',
      '172.16.0.0/12',
    ]);
  });
});
