import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule, ObserveInstrument } from './app.module.js';
import { configureApp, createFastifyAdapter } from './bootstrap.js';
import { AppConfigService } from './config/app-config.service.js';
import { validateEnv } from './config/env.schema.js';
import { AdmissionService } from './core/admission/admission.service.js';
import { initTelemetry } from './infrastructure/telemetry/otel.bootstrap.js';

async function bootstrap(): Promise<void> {
  const preValidated = validateEnv(process.env);
  const telemetry = await initTelemetry(preValidated);

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    createFastifyAdapter(preValidated),
    {
      bufferLogs: true,
      instrument: ObserveInstrument,
    },
  );

  await configureApp(app);

  const appConfig = app.get(AppConfigService);
  const admissionService = app.get(AdmissionService);
  const port = appConfig.get('PORT');
  const host = appConfig.get('HOST');
  const shutdownTimeoutMs = appConfig.get('SHUTDOWN_TIMEOUT_MS');

  let shuttingDown = false;
  const handleShutdownSignal = (): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    admissionService.startDraining();

    const forceTimer = setTimeout(() => {
      process.exit(1);
    }, shutdownTimeoutMs);
    forceTimer.unref();

    void Promise.allSettled([app.close(), telemetry.shutdown()]).finally(() => {
      clearTimeout(forceTimer);
      process.exit(0);
    });
  };

  process.once('SIGTERM', handleShutdownSignal);
  process.once('SIGINT', handleShutdownSignal);

  await app.listen(port, host);
}

await bootstrap();
