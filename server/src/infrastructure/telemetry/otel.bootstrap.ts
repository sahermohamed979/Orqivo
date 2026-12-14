import { NodeSDK } from '@opentelemetry/sdk-node';
import type { EnvConfig } from '../../config/env.schema.js';

export interface TelemetryHandle {
  enabled: boolean;
  shutdown: () => Promise<void>;
}

/**
 * Prepares OpenTelemetry without activating exporters unless OTEL_ENABLED=true
 * and an explicit collector endpoint is configured.
 */
export async function initTelemetry(config: EnvConfig): Promise<TelemetryHandle> {
  if (!config.OTEL_ENABLED || !config.OTEL_EXPORTER_OTLP_ENDPOINT) {
    return {
      enabled: false,
      shutdown: async () => undefined,
    };
  }

  const sdk = new NodeSDK({
    serviceName: config.OTEL_SERVICE_NAME,
  });

  sdk.start();

  return {
    enabled: true,
    shutdown: async () => {
      await sdk.shutdown();
    },
  };
}
