import { z } from 'zod';

// Production and local development share the conservative launch profile.
// Keep isolated load testing separate from normal runtime configuration.
const launchLimit = (ceiling: number, minimum = 1) =>
  z.coerce.number().int().min(minimum).max(ceiling).default(ceiling);

const booleanStringSchema = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

const optionalBooleanStringSchema = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === 'true'));

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional(),
);

const optionalUrl = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().url().optional(),
);

const logLevelSchema = z
  .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  .optional();

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'staging', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    HOST: z.string().min(1).default('127.0.0.1'),
    CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
    TRUST_PROXY: z
      .union([z.enum(['true', 'false']), z.string().min(1)])
      .default('false'),

    // Logging & OpenAPI docs
    LOG_LEVEL: logLevelSchema,
    SLOW_REQUEST_MS: z.coerce.number().int().min(50).max(60000).default(1000),
    API_DOCS_ENABLED: optionalBooleanStringSchema,

    // Single-instance launch ceilings (stack/43)
    MAX_HTTP_RPS: launchLimit(50),
    MAX_IN_FLIGHT_HTTP: launchLimit(25),
    HTTP_BODY_LIMIT_BYTES: launchLimit(1024 * 1024, 1024),
    HTTP_TIMEOUT_MS: launchLimit(15000, 1000),
    SHUTDOWN_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(1000)
      .max(60000)
      .default(15000),
    HEALTH_CHECK_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(100)
      .max(10000)
      .default(2000),
    RATE_LIMIT_MAX_KEYS: z.coerce
      .number()
      .int()
      .min(10)
      .max(100000)
      .default(10000),
    GLOBAL_MAX_CONCURRENT_TASKS: launchLimit(2),
    // Round down to whole MiB within the 6 GB decimal live R2 budget.
    GLOBAL_LIVE_STORAGE_BUDGET_MIB: launchLimit(
      Math.floor(6_000_000_000 / 2 ** 20),
      64,
    ),

    // Database configuration (YugabyteDB Aeon / PostgreSQL + Prisma 7)
    DATABASE_URL: optionalUrl,
    DATABASE_REQUIRED: booleanStringSchema,
    DB_POOL_MAX: launchLimit(5, 1).default(3),
    DB_CONNECTION_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(500)
      .max(30000)
      .default(5000),
    DB_IDLE_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(1000)
      .max(60000)
      .default(10000),
    DB_STATEMENT_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(500)
      .max(60000)
      .default(10000),

    // OpenTelemetry (exporters disabled unless OTEL_ENABLED=true)
    OTEL_ENABLED: booleanStringSchema,
    OTEL_EXPORTER_OTLP_ENDPOINT: optionalUrl,
    OTEL_SERVICE_NAME: z.string().min(1).default('ai-workspace-server'),

    // Feature/infrastructure safety flags
    ORACLE_ENABLED: booleanStringSchema,
    KAFKA_ENABLED: booleanStringSchema,
    LIVE_PAYMENTS_ENABLED: booleanStringSchema,

    // Inactive external service placeholders (Phase 02+ activation)
    VALKEY_URL: optionalUrl,
    KAFKA_BROKERS: optionalNonEmptyString,
    R2_ENDPOINT: optionalUrl,
    R2_BUCKET: optionalNonEmptyString,
    CLOUDFLARE_QUEUE_NAME: optionalNonEmptyString,
    BETTER_AUTH_URL: optionalUrl,
    BETTER_AUTH_SECRET: optionalNonEmptyString,
    GOOGLE_CLIENT_ID: optionalNonEmptyString,
    GOOGLE_CLIENT_SECRET: optionalNonEmptyString,

    // Optional NestJS Observe telemetry (inactive unless OBSERVE_APP_KEY is set)
    OBSERVE_APP_KEY: optionalNonEmptyString,
    OBSERVE_APP_SECRET: optionalNonEmptyString,
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      const origins = parseCorsOrigins(data.CORS_ORIGIN);
      if (origins.length === 0 || origins.includes('*')) {
        ctx.addIssue({
          code: 'custom',
          path: ['CORS_ORIGIN'],
          message:
            'Production CORS_ORIGIN must list explicit origins without wildcard *',
        });
      }
      if (data.DATABASE_REQUIRED && !data.DATABASE_URL) {
        ctx.addIssue({
          code: 'custom',
          path: ['DATABASE_URL'],
          message:
            'DATABASE_URL is required in production when DATABASE_REQUIRED=true',
        });
      }
      if (data.OTEL_ENABLED && !data.OTEL_EXPORTER_OTLP_ENDPOINT) {
        ctx.addIssue({
          code: 'custom',
          path: ['OTEL_EXPORTER_OTLP_ENDPOINT'],
          message:
            'OTEL_EXPORTER_OTLP_ENDPOINT is required in production when OTEL_ENABLED=true',
        });
      }
    }
  })
  .transform((data) => {
    const defaultLogLevel =
      data.NODE_ENV === 'test'
        ? 'silent'
        : data.NODE_ENV === 'development'
          ? 'debug'
          : 'info';

    const defaultApiDocsEnabled =
      data.NODE_ENV === 'development' || data.NODE_ENV === 'test';

    return {
      ...data,
      LOG_LEVEL: data.LOG_LEVEL ?? defaultLogLevel,
      API_DOCS_ENABLED: data.API_DOCS_ENABLED ?? defaultApiDocsEnabled,
    };
  });

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  return result.data;
}

export function parseCorsOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function parseTrustProxy(raw: string): boolean | string | string[] {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed.includes(',')) {
    return trimmed
      .split(',')
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
  }
  return trimmed;
}
