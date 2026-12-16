import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../../../config/env.schema.js';
import { getPlanVersion } from '../domain/plan-catalog.js';
import {
  canTransitionSubscription,
  type QuotaMetric,
  type QuotaReservation,
  type SubscriptionStatus,
} from '../domain/subscription.types.js';
import {
  SUBSCRIPTION_REPOSITORY,
  type SubscriptionRepository,
} from './subscription.ports.js';

export interface ReserveQuotaInput {
  workspaceId: string;
  operationId: string;
  metric: QuotaMetric;
  amount: number;
  windowKey: string;
  leaseDurationMs?: number;
  nowMs?: number;
}

export type ReserveQuotaResult =
  | {
      allowed: true;
      idempotentReplay: boolean;
      reservation: QuotaReservation;
      effectiveLimit: number;
      usedAfter: number;
    }
  | {
      allowed: false;
      statusCode: 400 | 403 | 409 | 429 | 503;
      reason:
        | 'invalid_reservation'
        | 'operation_conflict'
        | 'reservation_closed'
        | 'local_store_full'
        | 'subscription_inactive'
        | 'entitlement_missing'
        | 'workspace_quota_exceeded'
        | 'global_safety_limit_exceeded';
      effectiveLimit: number;
      used: number;
    };

@Injectable()
export class QuotaService {
  private readonly globalConcurrentTaskLimit: number;
  private readonly globalLiveStorageBudgetMiB: number;

  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY)
    private readonly repository: SubscriptionRepository,
    configService: ConfigService<EnvConfig, true>,
  ) {
    this.globalConcurrentTaskLimit = configService.get(
      'GLOBAL_MAX_CONCURRENT_TASKS',
      { infer: true },
    );
    this.globalLiveStorageBudgetMiB = configService.get(
      'GLOBAL_LIVE_STORAGE_BUDGET_MIB',
      { infer: true },
    );
  }

  // Keep reads, checks and commit synchronous in this local adapter. Replays
  // identify existing work and must never dispatch a second execution.
  async reserve(input: ReserveQuotaInput): Promise<ReserveQuotaResult> {
    if (
      !input ||
      typeof input.metric !== 'string' ||
      !Object.hasOwn(getPlanVersion('free').entitlements, input.metric)
    ) {
      return {
        allowed: false,
        statusCode: 400,
        reason: 'invalid_reservation',
        effectiveLimit: 0,
        used: 0,
      };
    }
    const { workspaceId, operationId, metric, amount, windowKey } = input;
    const now = input.nowMs ?? Date.now();
    const lease = input.leaseDurationMs ?? 30_000;
    const globalCap = this.getGlobalSafetyCap(metric);
    if (
      [workspaceId, operationId, windowKey].some(
        (key) => typeof key !== 'string' || !key.trim() || key.length > 256,
      ) ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(now) ||
      now < 0 ||
      !Number.isSafeInteger(lease) ||
      lease <= 0 ||
      !Number.isSafeInteger(now + lease) ||
      (globalCap !== null && windowKey !== 'live')
    ) {
      return {
        allowed: false,
        statusCode: 400,
        reason: 'invalid_reservation',
        effectiveLimit: 0,
        used: 0,
      };
    }

    const subscription = this.repository.getWorkspaceSubscription(workspaceId);
    if (
      subscription &&
      ((subscription.status !== 'active' &&
        subscription.status !== 'trialing') ||
        !(
          Date.parse(subscription.currentPeriodStart) <= now &&
          now < Date.parse(subscription.currentPeriodEnd)
        ))
    ) {
      return {
        allowed: false,
        statusCode: 403,
        reason: 'subscription_inactive',
        effectiveLimit: 0,
        used: 0,
      };
    }

    const plan = getPlanVersion(subscription?.planCode ?? 'free');
    const entitlement = plan?.entitlements?.[metric];
    const workspaceLimit = Math.min(
      entitlement,
      subscription?.overrides?.[metric] ?? entitlement,
    );
    if (
      !Number.isSafeInteger(workspaceLimit) ||
      workspaceLimit < 0 ||
      (subscription && plan?.version !== subscription.planVersion)
    ) {
      return {
        allowed: false,
        statusCode: 403,
        reason: 'entitlement_missing',
        effectiveLimit: 0,
        used: 0,
      };
    }

    const effectiveLimit = Math.min(
      workspaceLimit,
      globalCap ?? workspaceLimit,
    );
    let used = this.repository.getUsage(workspaceId, metric, windowKey);
    const existing = this.repository.getReservation(workspaceId, operationId);
    if (existing) {
      if (
        existing.metric !== metric ||
        existing.windowKey !== windowKey ||
        existing.reservedAmount !== amount
      ) {
        return {
          allowed: false,
          statusCode: 409,
          reason: 'operation_conflict',
          effectiveLimit,
          used,
        };
      }
      if (existing.status === 'reserved' && existing.expiresAtMs <= now) {
        this.settle(existing, 'expired', 0);
      }
      if (existing.status !== 'reserved' || existing.expiresAtMs <= now) {
        return {
          allowed: false,
          statusCode: 409,
          reason: 'reservation_closed',
          effectiveLimit,
          used: this.repository.getUsage(workspaceId, metric, windowKey),
        };
      }
      return {
        allowed: true,
        idempotentReplay: true,
        reservation: existing,
        effectiveLimit,
        usedAfter: used,
      };
    }

    // Recheck after reclaiming abandoned local leases. Do not scan the
    // bounded store on the normal admission path or yield between checks.
    if (
      used + amount > workspaceLimit ||
      (globalCap !== null &&
        this.repository.getGlobalUsage(metric) + amount > globalCap)
    ) {
      this.expireStaleReservations(now);
      used = this.repository.getUsage(workspaceId, metric, windowKey);
    }
    if (used + amount > workspaceLimit) {
      return {
        allowed: false,
        statusCode: 429,
        reason: 'workspace_quota_exceeded',
        effectiveLimit,
        used,
      };
    }
    if (
      globalCap !== null &&
      this.repository.getGlobalUsage(metric) + amount > globalCap
    ) {
      return {
        allowed: false,
        statusCode: 429,
        reason: 'global_safety_limit_exceeded',
        effectiveLimit,
        used,
      };
    }

    const reservation: QuotaReservation = {
      operationId,
      workspaceId,
      metric,
      windowKey,
      reservedAmount: amount,
      status: 'reserved',
      expiresAtMs: now + lease,
      createdAtMs: now,
    };
    if (!this.repository.commitReservation(reservation, amount)) {
      return {
        allowed: false,
        statusCode: 503,
        reason: 'local_store_full',
        effectiveLimit,
        used,
      };
    }
    return {
      allowed: true,
      idempotentReplay: false,
      reservation,
      effectiveLimit,
      usedAfter: used + amount,
    };
  }

  async finalize(
    workspaceId: string,
    operationId: string,
    actualAmount: number,
    nowMs = Date.now(),
  ): Promise<QuotaReservation | null> {
    const reservation = this.repository.getReservation(
      workspaceId,
      operationId,
    );
    if (!reservation || reservation.status !== 'reserved') return reservation;
    if (!Number.isSafeInteger(nowMs) || nowMs < reservation.createdAtMs)
      throw new RangeError('Invalid settlement time');
    if (reservation.expiresAtMs <= nowMs)
      return this.settle(reservation, 'expired', 0);
    if (
      !Number.isSafeInteger(actualAmount) ||
      actualAmount < 0 ||
      actualAmount > reservation.reservedAmount
    ) {
      throw new RangeError('Actual usage must be within the reserved amount');
    }
    return this.settle(reservation, 'finalized', actualAmount);
  }

  async refund(
    workspaceId: string,
    operationId: string,
  ): Promise<QuotaReservation | null> {
    const reservation = this.repository.getReservation(
      workspaceId,
      operationId,
    );
    if (!reservation || reservation.status !== 'reserved') return reservation;
    return this.settle(reservation, 'refunded', 0);
  }

  // No durable worker exists yet. A persistent adapter must fence the worker
  // and reconcile committed work before reclaiming an expired reservation.
  expireStaleReservations(nowMs = Date.now()): number {
    const expired = this.repository.listExpiredReservations(nowMs);
    for (const reservation of expired) this.settle(reservation, 'expired', 0);
    return expired.length;
  }

  private settle(
    reservation: QuotaReservation,
    status: Exclude<QuotaReservation['status'], 'reserved'>,
    finalAmount: number,
  ): QuotaReservation {
    const settled = { ...reservation, status, finalAmount };
    const retained = reservation.metric === 'concurrentTasks' ? 0 : finalAmount;
    this.repository.commitReservation(
      settled,
      retained - reservation.reservedAmount,
    );
    return settled;
  }

  async transitionStatus(
    workspaceId: string,
    targetStatus: SubscriptionStatus,
  ): Promise<boolean> {
    const subscription = this.repository.getWorkspaceSubscription(workspaceId);
    if (!subscription) {
      return false;
    }
    if (!canTransitionSubscription(subscription.status, targetStatus)) {
      return false;
    }
    this.repository.saveWorkspaceSubscription({
      ...subscription,
      status: targetStatus,
    });
    return true;
  }

  private getGlobalSafetyCap(metric: QuotaMetric): number | null {
    if (metric === 'concurrentTasks') {
      return this.globalConcurrentTaskLimit;
    }
    if (metric === 'attachmentStorageMiB') {
      return this.globalLiveStorageBudgetMiB;
    }
    return null;
  }
}
