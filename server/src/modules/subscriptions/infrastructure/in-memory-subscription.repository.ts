import { Injectable } from '@nestjs/common';
import type {
  QuotaMetric,
  QuotaReservation,
  WorkspaceSubscription,
} from '../domain/subscription.types.js';
import type { SubscriptionRepository } from '../application/subscription.ports.js';

// Fail closed when full. Never evict a deduplication key to admit new work.
// Each reservation creates at most one usage key. All data is process-local.
const MAX_LOCAL_RECORDS = 10_000;

@Injectable()
export class InMemorySubscriptionRepository implements SubscriptionRepository {
  private readonly subscriptions = new Map<string, WorkspaceSubscription>();
  private readonly usage = new Map<string, number>();
  private readonly totals = new Map<QuotaMetric, number>();
  private readonly reservations = new Map<string, QuotaReservation>();

  getWorkspaceSubscription(workspaceId: string): WorkspaceSubscription | null {
    const subscription = this.subscriptions.get(workspaceId);
    return subscription ? structuredClone(subscription) : null;
  }

  saveWorkspaceSubscription(subscription: WorkspaceSubscription): void {
    if (
      this.subscriptions.size >= MAX_LOCAL_RECORDS &&
      !this.subscriptions.has(subscription.workspaceId)
    ) {
      throw new Error('Local subscription store full');
    }
    this.subscriptions.set(
      subscription.workspaceId,
      structuredClone(subscription),
    );
  }

  getUsage(
    workspaceId: string,
    metric: QuotaMetric,
    windowKey: string,
  ): number {
    return (
      this.usage.get(JSON.stringify([workspaceId, metric, windowKey])) ?? 0
    );
  }

  getGlobalUsage(metric: QuotaMetric): number {
    return this.totals.get(metric) ?? 0;
  }

  getReservation(
    workspaceId: string,
    operationId: string,
  ): QuotaReservation | null {
    const existing = this.reservations.get(
      JSON.stringify([workspaceId, operationId]),
    );
    return existing ? { ...existing } : null;
  }

  commitReservation(
    reservation: QuotaReservation,
    usageDelta: number,
  ): boolean {
    const { workspaceId, operationId, metric, windowKey } = reservation;
    const key = JSON.stringify([workspaceId, operationId]);
    const existing = this.reservations.get(key);
    if (!existing && this.reservations.size >= MAX_LOCAL_RECORDS) return false;
    if (
      existing
        ? existing.status !== 'reserved' || reservation.status === 'reserved'
        : reservation.status !== 'reserved'
    ) {
      throw new Error('Invalid reservation transition');
    }

    const usageKey = JSON.stringify([workspaceId, metric, windowKey]);
    const next = (this.usage.get(usageKey) ?? 0) + usageDelta;
    const total = this.getGlobalUsage(metric) + usageDelta;
    if (next < 0 || total < 0 || !Number.isSafeInteger(total)) {
      throw new Error('Invalid quota accounting');
    }
    this.usage.set(usageKey, next);
    this.totals.set(metric, total);
    this.reservations.set(key, { ...reservation });
    return true;
  }

  listExpiredReservations(nowMs: number): QuotaReservation[] {
    const expired: QuotaReservation[] = [];
    for (const reservation of this.reservations.values()) {
      if (
        reservation.status === 'reserved' &&
        reservation.expiresAtMs <= nowMs
      ) {
        expired.push({ ...reservation });
      }
    }
    return expired;
  }
}
