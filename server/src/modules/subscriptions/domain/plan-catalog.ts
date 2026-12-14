import type { PlanCode, PlanVersion } from './subscription.types.js';

/**
 * Immutable versioned Free/Pro/Business plan definitions (stack/33).
 * These numbers are provisional hypotheses, NOT finalized sale commitments.
 * Global safety limits always override workspace tiers.
 */
export const PLAN_CATALOG_V1: Readonly<Record<PlanCode, PlanVersion>> = Object.freeze({
  free: Object.freeze({
    planCode: 'free',
    version: 1,
    immutable: true,
    displayName: 'Free',
    pricingStatus: 'unfinalized',
    entitlements: Object.freeze({
      activeAgents: 2,
      groups: 3,
      apiRequestsPerMin: 30,
      aiTasksPerDay: 50,
      concurrentTasks: 1,
      attachmentStorageMiB: 50,
      automaticTurnsPerInteraction: 3,
      delegationDepth: 1,
      messagesPerDay: 200,
      socketConnections: 3,
    }),
  }),
  pro: Object.freeze({
    planCode: 'pro',
    version: 1,
    immutable: true,
    displayName: 'Pro',
    pricingStatus: 'unfinalized',
    entitlements: Object.freeze({
      activeAgents: 10,
      groups: 15,
      apiRequestsPerMin: 120,
      aiTasksPerDay: 500,
      concurrentTasks: 3,
      attachmentStorageMiB: 500,
      automaticTurnsPerInteraction: 5,
      delegationDepth: 2,
      messagesPerDay: 2000,
      socketConnections: 15,
    }),
  }),
  business: Object.freeze({
    planCode: 'business',
    version: 1,
    immutable: true,
    displayName: 'Business',
    pricingStatus: 'unfinalized',
    entitlements: Object.freeze({
      activeAgents: 30,
      groups: 50,
      apiRequestsPerMin: 300,
      aiTasksPerDay: 2000,
      concurrentTasks: 5,
      attachmentStorageMiB: 2048,
      automaticTurnsPerInteraction: 8,
      delegationDepth: 3,
      messagesPerDay: 10000,
      socketConnections: 40,
    }),
  }),
});

export function getPlanVersion(planCode: PlanCode): PlanVersion {
  return PLAN_CATALOG_V1[planCode];
}

export function listPlanVersions(): PlanVersion[] {
  return [
    PLAN_CATALOG_V1.free,
    PLAN_CATALOG_V1.pro,
    PLAN_CATALOG_V1.business,
  ];
}
