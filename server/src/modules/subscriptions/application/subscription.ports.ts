import type {
  QuotaMetric,
  QuotaReservation,
  WorkspaceSubscription,
} from '../domain/subscription.types.js';

export const SUBSCRIPTION_REPOSITORY = Symbol('SUBSCRIPTION_REPOSITORY');

// Synchronous, single-process prototype. A shared DB implementation must move
// the entire policy check and mutation into one transaction before adding I/O.
export interface SubscriptionRepository {
  getWorkspaceSubscription(workspaceId: string): WorkspaceSubscription | null;
  saveWorkspaceSubscription(subscription: WorkspaceSubscription): void;
  getUsage(workspaceId: string, metric: QuotaMetric, windowKey: string): number;
  getGlobalUsage(metric: QuotaMetric): number;
  getReservation(
    workspaceId: string,
    operationId: string,
  ): QuotaReservation | null;
  commitReservation(reservation: QuotaReservation, usageDelta: number): boolean;
  listExpiredReservations(nowMs: number): QuotaReservation[];
}
