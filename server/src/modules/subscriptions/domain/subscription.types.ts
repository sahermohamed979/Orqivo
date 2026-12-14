export type PlanCode = 'free' | 'pro' | 'business';

export type SubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'expired';

export type QuotaMetric =
  | 'activeAgents'
  | 'groups'
  | 'apiRequestsPerMin'
  | 'aiTasksPerDay'
  | 'concurrentTasks'
  | 'attachmentStorageMiB'
  | 'automaticTurnsPerInteraction'
  | 'delegationDepth'
  | 'messagesPerDay'
  | 'socketConnections';

export type PlanEntitlements = Record<QuotaMetric, number>;

export interface PlanVersion {
  planCode: PlanCode;
  version: number;
  immutable: true;
  displayName: string;
  pricingStatus: 'unfinalized';
  entitlements: PlanEntitlements;
}

export interface WorkspaceSubscription {
  workspaceId: string;
  planCode: PlanCode;
  planVersion: number;
  status: SubscriptionStatus;
  cancelAtPeriodEnd: boolean;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  overrides?: Partial<PlanEntitlements>;
}

export type ReservationStatus = 'reserved' | 'finalized' | 'refunded' | 'expired';

export interface QuotaReservation {
  operationId: string;
  workspaceId: string;
  metric: QuotaMetric;
  windowKey: string;
  reservedAmount: number;
  finalAmount?: number;
  status: ReservationStatus;
  expiresAtMs: number;
  createdAtMs: number;
}

export const ALLOWED_SUBSCRIPTION_TRANSITIONS: Record<
  SubscriptionStatus,
  readonly SubscriptionStatus[]
> = {
  trialing: ['active', 'past_due', 'canceled', 'expired'],
  active: ['past_due', 'canceled', 'expired'],
  past_due: ['active', 'canceled', 'expired'],
  canceled: ['active', 'expired'],
  expired: ['active'],
};

export function canTransitionSubscription(
  from: SubscriptionStatus,
  to: SubscriptionStatus,
): boolean {
  return ALLOWED_SUBSCRIPTION_TRANSITIONS[from].includes(to);
}
