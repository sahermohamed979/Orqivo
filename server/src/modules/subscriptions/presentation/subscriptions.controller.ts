import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
  ApiTooManyRequestsResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorEnvelopeDto } from '../../../common/types/api-response.type.js';
import type { EnvConfig } from '../../../config/env.schema.js';
import { listPlanVersions } from '../domain/plan-catalog.js';
import type { PlanVersion } from '../domain/subscription.types.js';

export class GlobalSafetyLimitsDto {
  @ApiProperty({ example: 2 })
  maxConcurrentTasks!: number;

  @ApiProperty({ example: 5722 })
  liveStorageBudgetMiB!: number;
}

export class PlansCatalogResponseDto {
  @ApiProperty({
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  })
  plans!: PlanVersion[];

  @ApiProperty({ example: false })
  livePaymentsEnabled!: boolean;

  @ApiProperty({ type: GlobalSafetyLimitsDto })
  globalSafetyLimits!: GlobalSafetyLimitsDto;
}

export type PlansCatalogResponse = PlansCatalogResponseDto;

@ApiTags('Subscriptions')
@Controller('api/v1/plans')
export class SubscriptionsController {
  constructor(private readonly configService: ConfigService<EnvConfig, true>) {}

  @Get()
  @ApiOperation({
    summary: 'List immutable V2.2 plan entitlements and global safety caps',
  })
  @ApiOkResponse({ type: PlansCatalogResponseDto })
  @ApiTooManyRequestsResponse({ type: ApiErrorEnvelopeDto })
  getPlans(): PlansCatalogResponse {
    return {
      plans: listPlanVersions(),
      livePaymentsEnabled: this.configService.get('LIVE_PAYMENTS_ENABLED', {
        infer: true,
      }),
      globalSafetyLimits: {
        maxConcurrentTasks: this.configService.get(
          'GLOBAL_MAX_CONCURRENT_TASKS',
          { infer: true },
        ),
        liveStorageBudgetMiB: this.configService.get(
          'GLOBAL_LIVE_STORAGE_BUDGET_MIB',
          { infer: true },
        ),
      },
    };
  }
}
