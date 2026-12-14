import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from './env.schema.js';

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<EnvConfig, true>) {}

  get<K extends keyof EnvConfig>(key: K): EnvConfig[K] {
    return this.configService.get(key, { infer: true });
  }

  isProduction(): boolean {
    return this.get('NODE_ENV') === 'production';
  }

  isApiDocsEnabled(): boolean {
    return this.get('API_DOCS_ENABLED');
  }

  isDatabaseConfigured(): boolean {
    return Boolean(this.get('DATABASE_URL'));
  }
}
