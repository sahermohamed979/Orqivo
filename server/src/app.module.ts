import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter.js';
import { AppConfigModule } from './config/app-config.module.js';
import { AppConfigService } from './config/app-config.service.js';
import { AdmissionModule } from './core/admission/admission.module.js';
import { HealthModule } from './health/health.module.js';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { createPinoHttpOptions } from './infrastructure/logger/logger.config.js';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (appConfig: AppConfigService) =>
        createPinoHttpOptions({
          NODE_ENV: appConfig.get('NODE_ENV'),
          PORT: appConfig.get('PORT'),
          HOST: appConfig.get('HOST'),
          CORS_ORIGIN: appConfig.get('CORS_ORIGIN'),
          TRUST_PROXY: appConfig.get('TRUST_PROXY'),
          LOG_LEVEL: appConfig.get('LOG_LEVEL'),
          SLOW_REQUEST_MS: appConfig.get('SLOW_REQUEST_MS'),
          API_DOCS_ENABLED: appConfig.get('API_DOCS_ENABLED'),
          MAX_HTTP_RPS: appConfig.get('MAX_HTTP_RPS'),
          MAX_IN_FLIGHT_HTTP: appConfig.get('MAX_IN_FLIGHT_HTTP'),
          HTTP_BODY_LIMIT_BYTES: appConfig.get('HTTP_BODY_LIMIT_BYTES'),
          HTTP_TIMEOUT_MS: appConfig.get('HTTP_TIMEOUT_MS'),
          SHUTDOWN_TIMEOUT_MS: appConfig.get('SHUTDOWN_TIMEOUT_MS'),
          HEALTH_CHECK_TIMEOUT_MS: appConfig.get('HEALTH_CHECK_TIMEOUT_MS'),
          RATE_LIMIT_MAX_KEYS: appConfig.get('RATE_LIMIT_MAX_KEYS'),
          GLOBAL_MAX_CONCURRENT_TASKS: appConfig.get(
            'GLOBAL_MAX_CONCURRENT_TASKS',
          ),
          GLOBAL_LIVE_STORAGE_BUDGET_MIB: appConfig.get(
            'GLOBAL_LIVE_STORAGE_BUDGET_MIB',
          ),
          DATABASE_URL: appConfig.get('DATABASE_URL'),
          DATABASE_REQUIRED: appConfig.get('DATABASE_REQUIRED'),
          DB_POOL_MAX: appConfig.get('DB_POOL_MAX'),
          DB_CONNECTION_TIMEOUT_MS: appConfig.get('DB_CONNECTION_TIMEOUT_MS'),
          DB_IDLE_TIMEOUT_MS: appConfig.get('DB_IDLE_TIMEOUT_MS'),
          DB_STATEMENT_TIMEOUT_MS: appConfig.get('DB_STATEMENT_TIMEOUT_MS'),
          OTEL_ENABLED: appConfig.get('OTEL_ENABLED'),
          OTEL_EXPORTER_OTLP_ENDPOINT: appConfig.get(
            'OTEL_EXPORTER_OTLP_ENDPOINT',
          ),
          OTEL_SERVICE_NAME: appConfig.get('OTEL_SERVICE_NAME'),
          ORACLE_ENABLED: appConfig.get('ORACLE_ENABLED'),
          KAFKA_ENABLED: appConfig.get('KAFKA_ENABLED'),
          LIVE_PAYMENTS_ENABLED: appConfig.get('LIVE_PAYMENTS_ENABLED'),
          VALKEY_URL: appConfig.get('VALKEY_URL'),
          KAFKA_BROKERS: appConfig.get('KAFKA_BROKERS'),
          R2_ENDPOINT: appConfig.get('R2_ENDPOINT'),
          R2_BUCKET: appConfig.get('R2_BUCKET'),
          CLOUDFLARE_QUEUE_NAME: appConfig.get('CLOUDFLARE_QUEUE_NAME'),
          BETTER_AUTH_URL: appConfig.get('BETTER_AUTH_URL'),
          BETTER_AUTH_SECRET: appConfig.get('BETTER_AUTH_SECRET'),
          GOOGLE_CLIENT_ID: appConfig.get('GOOGLE_CLIENT_ID'),
          GOOGLE_CLIENT_SECRET: appConfig.get('GOOGLE_CLIENT_SECRET'),
          OBSERVE_APP_KEY: appConfig.get('OBSERVE_APP_KEY'),
          OBSERVE_APP_SECRET: appConfig.get('OBSERVE_APP_SECRET'),
        }),
    }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'server',
    }),
    DatabaseModule,
    AdmissionModule,
    HealthModule,
    SubscriptionsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
