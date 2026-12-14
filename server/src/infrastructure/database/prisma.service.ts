import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { AppConfigService } from '../../config/app-config.service.js';
import { PrismaClient } from '../../generated/prisma/client.js';

export type DatabaseHealthStatus =
  | { status: 'not_configured' }
  | { status: 'up'; latencyMs: number }
  | { status: 'down'; latencyMs: number };

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private pool: pg.Pool | null = null;
  private client: PrismaClient | null = null;

  constructor(private readonly appConfig: AppConfigService) {}

  isConfigured(): boolean {
    return this.appConfig.isDatabaseConfigured();
  }

  async onModuleInit(): Promise<void> {
    if (!this.isConfigured()) {
      return;
    }

    this.ensureInitialized();

    if (this.appConfig.get('DATABASE_REQUIRED') && this.client) {
      await this.client.$connect();
    }
  }

  getClient(): PrismaClient {
    const client = this.ensureInitialized();
    if (!client) {
      throw new Error(
        'Database is not configured. Set DATABASE_URL before executing queries.',
      );
    }
    return client;
  }

  async withTransaction<T>(
    fn: (tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0]) => Promise<T>,
  ): Promise<T> {
    const client = this.getClient();
    const timeoutMs = this.appConfig.get('DB_STATEMENT_TIMEOUT_MS');
    const connectionTimeoutMs = this.appConfig.get('DB_CONNECTION_TIMEOUT_MS');

    return client.$transaction(fn, {
      maxWait: connectionTimeoutMs,
      timeout: timeoutMs,
    });
  }

  async checkHealth(timeoutMs?: number): Promise<DatabaseHealthStatus> {
    if (!this.isConfigured()) {
      return { status: 'not_configured' };
    }

    const effectiveTimeoutMs =
      timeoutMs ?? this.appConfig.get('HEALTH_CHECK_TIMEOUT_MS');
    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      const client = this.getClient();
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new Error('Database health check timed out'));
        }, effectiveTimeoutMs);
      });

      await Promise.race([client.$queryRaw`SELECT 1`, timeoutPromise]);
      return { status: 'up', latencyMs: Date.now() - startedAt };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown database error';
      this.logger.warn(`Database health check failed: ${message}`);
      return { status: 'down', latencyMs: Date.now() - startedAt };
    } finally {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    const shutdownDeadlineMs = Math.min(
      5000,
      this.appConfig.get('SHUTDOWN_TIMEOUT_MS'),
    );
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      const closeWork = async (): Promise<void> => {
        if (this.client) {
          await this.client.$disconnect();
          this.client = null;
        }
        if (this.pool) {
          await this.pool.end();
          this.pool = null;
        }
      };

      const timeoutPromise = new Promise<void>((resolve) => {
        timer = setTimeout(() => {
          this.logger.warn('Database shutdown reached bounded deadline');
          resolve();
        }, shutdownDeadlineMs);
      });

      await Promise.race([closeWork(), timeoutPromise]);
    } finally {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    }
  }

  private ensureInitialized(): PrismaClient | null {
    if (this.client) {
      return this.client;
    }

    const databaseUrl = this.appConfig.get('DATABASE_URL');
    if (!databaseUrl) {
      return null;
    }

    const pool = new pg.Pool({
      connectionString: databaseUrl,
      max: this.appConfig.get('DB_POOL_MAX'),
      connectionTimeoutMillis: this.appConfig.get('DB_CONNECTION_TIMEOUT_MS'),
      idleTimeoutMillis: this.appConfig.get('DB_IDLE_TIMEOUT_MS'),
      statement_timeout: this.appConfig.get('DB_STATEMENT_TIMEOUT_MS'),
      allowExitOnIdle: true,
    });

    const adapter = new PrismaPg(pool);
    this.pool = pool;
    this.client = new PrismaClient({ adapter });

    return this.client;
  }
}
