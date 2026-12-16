import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AppConfigService } from '../config/app-config.service.js';
import {
  AdmissionService,
  type AdmissionMetricsSnapshot,
} from '../core/admission/admission.service.js';
import {
  PrismaService,
  type DatabaseHealthStatus,
} from '../infrastructure/database/prisma.service.js';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  status!: 'ok';

  @ApiProperty({ example: 'server' })
  service!: 'server';

  @ApiProperty({ example: '2026-12-14T20:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: 12 })
  uptimeSeconds!: number;
}

export class DatabaseDependencyDto {
  @ApiProperty({ enum: ['not_configured', 'up', 'down'] })
  status!: 'not_configured' | 'up' | 'down';

  @ApiPropertyOptional({ example: 4 })
  latencyMs?: number;
}

export class ReadinessDependenciesDto {
  @ApiProperty({ type: DatabaseDependencyDto })
  database!: DatabaseHealthStatus;
}

export class ReadinessResponseDto {
  @ApiProperty({ enum: ['ready', 'degraded', 'draining', 'unhealthy'] })
  status!: 'ready' | 'degraded' | 'draining' | 'unhealthy';

  @ApiProperty({ example: 'server' })
  service!: 'server';

  @ApiProperty({ example: '2026-12-14T20:00:00.000Z' })
  timestamp!: string;

  @ApiPropertyOptional({ type: ReadinessDependenciesDto })
  dependencies?: ReadinessDependenciesDto;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  admission?: AdmissionMetricsSnapshot;
}

export type HealthResponse = HealthResponseDto;
export type ReadinessResponse = ReadinessResponseDto;

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly admissionService: AdmissionService,
    private readonly prismaService: PrismaService,
    private readonly appConfig: AppConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Liveness probe (legacy alias)' })
  @ApiOkResponse({ type: HealthResponseDto })
  getHealth(): HealthResponse {
    return this.buildLiveness();
  }

  @Get('live')
  @ApiOperation({
    summary: 'Liveness probe (process only, zero external dependencies)',
  })
  @ApiOkResponse({ type: HealthResponseDto })
  getLiveness(): HealthResponse {
    return this.buildLiveness();
  }

  @Get('ready')
  @ApiOperation({
    summary: 'Readiness probe (admission state and mandatory dependencies)',
  })
  @ApiOkResponse({ type: ReadinessResponseDto })
  @ApiServiceUnavailableResponse({ type: ReadinessResponseDto })
  async getReadiness(): Promise<ReadinessResponse> {
    if (this.admissionService.isDraining()) {
      throw new ServiceUnavailableException({ status: 'draining' });
    }
    const database = await this.prismaService.checkHealth(
      this.appConfig.get('HEALTH_CHECK_TIMEOUT_MS'),
    );
    const admission = this.admissionService.getMetrics();
    const dbRequired =
      this.appConfig.isProduction() || this.appConfig.get('DATABASE_REQUIRED');

    const dbUnhealthy =
      database.status === 'down' ||
      (dbRequired && database.status === 'not_configured');

    const status: ReadinessResponse['status'] =
      this.admissionService.isDraining()
        ? 'draining'
        : dbUnhealthy
          ? 'unhealthy'
          : admission.pressure.state === 'OVERLOAD' ||
              admission.pressure.state === 'CRITICAL'
            ? 'degraded'
            : 'ready';

    const readiness: ReadinessResponse = {
      status,
      service: 'server',
      timestamp: new Date().toISOString(),
      ...(!this.appConfig.isProduction() &&
      this.appConfig.get('NODE_ENV') !== 'staging'
        ? { dependencies: { database }, admission }
        : {}),
    };

    if (status === 'draining' || status === 'unhealthy') {
      throw new ServiceUnavailableException(readiness);
    }

    return readiness;
  }

  private buildLiveness(): HealthResponse {
    return {
      status: 'ok',
      service: 'server',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }
}
