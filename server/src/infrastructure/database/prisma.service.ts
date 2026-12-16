import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { isIP } from 'node:net';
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
  private probe?: Promise<DatabaseHealthStatus>;
  private closing = false;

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
    fn: (
      tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
    ) => Promise<T>,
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

    if (this.closing) return { status: 'down', latencyMs: 0 };
    if (this.probe) return this.probe;

    const deadline = Math.min(
      timeoutMs ?? Infinity,
      this.appConfig.get('HEALTH_CHECK_TIMEOUT_MS'),
    );
    const startedAt = Date.now();
    // Cache the timed-out result until the actual query settles. Repeated
    // probes cannot queue new acquisitions or callbacks on a stuck query.
    this.probe = new Promise<DatabaseHealthStatus>((resolve) => {
      const finish = (status: 'up' | 'down') =>
        resolve({ status, latencyMs: Date.now() - startedAt });
      const timer = setTimeout(() => finish('down'), deadline);
      const settle = (status: 'up' | 'down') => {
        clearTimeout(timer);
        this.probe = undefined;
        finish(this.closing ? 'down' : status);
      };
      void Promise.resolve()
        .then(() => this.getClient().$queryRaw`SELECT 1`)
        .then(
          () => settle('up'),
          () => settle('down'),
        );
    });
    return this.probe;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    const shutdownDeadlineMs = Math.min(
      5000,
      this.appConfig.get('SHUTDOWN_TIMEOUT_MS'),
    );
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      const closeWork = async (): Promise<void> => {
        const client = this.client;
        const pool = this.pool;
        this.client = null;
        this.pool = null;
        // The adapter does not own an externally supplied pool.
        const closed = await Promise.allSettled([
          Promise.resolve().then(() => client?.$disconnect()),
          Promise.resolve().then(() => pool?.end()),
        ]);
        if (closed.some((result) => result.status === 'rejected'))
          this.logger.warn('Database resource cleanup failed');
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
    if (this.closing) throw new Error('Database service is shutting down');
    if (this.client) {
      return this.client;
    }

    const databaseUrl = this.appConfig.get('DATABASE_URL');
    if (!databaseUrl) {
      return null;
    }

    const url = new URL(databaseUrl);
    const host = url.hostname.replace(/^\[|\]$/g, '');
    const local = ['localhost', '127.0.0.1', '::1'].includes(host);
    const env = this.appConfig.get('NODE_ENV');
    const tls =
      !local ||
      env === 'production' ||
      env === 'staging' ||
      url.searchParams.has('sslmode');
    // pg reparses connection strings and can replace ssl and timeout options.
    // Only validated endpoint fields enter the pool. NODE_EXTRA_CA_CERTS
    // can point to a read-only cluster CA mounted at process startup.
    const statementMs = this.appConfig.get('DB_STATEMENT_TIMEOUT_MS');
    const pool = new pg.Pool({
      host,
      port: Number(url.port || 5432),
      database: decodeURIComponent(url.pathname.slice(1)),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      ssl: tls
        ? {
            rejectUnauthorized: true,
            ...(isIP(host) ? {} : { servername: host }),
          }
        : false,
      max: this.appConfig.get('DB_POOL_MAX'),
      connectionTimeoutMillis: this.appConfig.get('DB_CONNECTION_TIMEOUT_MS'),
      idleTimeoutMillis: this.appConfig.get('DB_IDLE_TIMEOUT_MS'),
      statement_timeout: statementMs,
      query_timeout: statementMs + 250,
      allowExitOnIdle: true,
    });

    pool.on('error', () => this.logger.warn('Database idle connection failed'));
    const adapter = new PrismaPg(pool, { disposeExternalPool: false });
    this.pool = pool;
    this.client = new PrismaClient({ adapter });

    return this.client;
  }
}
