import { ConfigService } from '@nestjs/config';
import { validateEnv, type EnvConfig } from '../../../config/env.schema.js';
import { InMemorySubscriptionRepository } from '../infrastructure/in-memory-subscription.repository.js';
import { QuotaService } from './quota.service.js';

function createMockConfig(
  overrides: Partial<EnvConfig> = {},
): ConfigService<EnvConfig, true> {
  const defaults = validateEnv({ NODE_ENV: 'test', ...overrides });
  return {
    get: (key: keyof EnvConfig) => defaults[key],
  } as ConfigService<EnvConfig, true>;
}

describe('QuotaService (local subscription engine)', () => {
  let repo: InMemorySubscriptionRepository;
  let quotaService: QuotaService;

  beforeEach(() => {
    repo = new InMemorySubscriptionRepository();
    quotaService = new QuotaService(repo, createMockConfig());
  });

  it('admits a new operation after an abandoned task expires without a replay', async () => {
    const task = {
      workspaceId: 'workspace',
      operationId: 'abandoned',
      metric: 'concurrentTasks' as const,
      windowKey: 'live',
      amount: 1,
      nowMs: 100,
      leaseDurationMs: 10,
    };
    expect((await quotaService.reserve(task)).allowed).toBe(true);
    expect(
      await quotaService.reserve({ ...task, operationId: 'new', nowMs: 110 }),
    ).toMatchObject({ allowed: true, usedAfter: 1 });
    expect(repo.getGlobalUsage(task.metric)).toBe(1);
    expect(
      repo.getReservation(task.workspaceId, task.operationId)?.status,
    ).toBe('expired');
  });

  it('retains completed Free tasks in the daily quota until the next window', async () => {
    const task = {
      workspaceId: 'ws-free',
      operationId: 'today',
      metric: 'aiTasksPerDay' as const,
      windowKey: '2026-12-14',
      amount: 50,
    };
    expect((await quotaService.reserve(task)).allowed).toBe(true);
    await quotaService.finalize(task.workspaceId, task.operationId, 50);
    const next = { ...task, operationId: 'next', amount: 1 };
    expect(await quotaService.reserve(next)).toMatchObject({
      allowed: false,
      statusCode: 429,
      effectiveLimit: 50,
      used: 50,
    });
    expect(
      await quotaService.reserve({ ...next, windowKey: '2026-12-15' }),
    ).toMatchObject({ allowed: true, usedAfter: 1 });
  });

  it('defaults to Free plan limits and rejects excess reservations with 429', async () => {
    const r1 = await quotaService.reserve({
      workspaceId: 'ws-free',
      operationId: 'op-1',
      metric: 'concurrentTasks',
      amount: 1,
      windowKey: 'live',
    });
    expect(r1.allowed).toBe(true);

    const r2 = await quotaService.reserve({
      workspaceId: 'ws-free',
      operationId: 'op-2',
      metric: 'concurrentTasks',
      amount: 1,
      windowKey: 'live',
    });
    expect(r2.allowed).toBe(false);
    if (!r2.allowed) {
      expect(r2.statusCode).toBe(429);
      expect(r2.reason).toBe('workspace_quota_exceeded');
    }
  });

  it('enforces global safety ceiling (2) even for Business plan (5)', async () => {
    repo.saveWorkspaceSubscription({
      workspaceId: 'ws-biz',
      planCode: 'business',
      planVersion: 1,
      status: 'active',
      cancelAtPeriodEnd: false,
      currentPeriodStart: '2000-12-01T00:00:00.000Z',
      currentPeriodEnd: '2100-01-01T00:00:00.000Z',
    });

    const first = await quotaService.reserve({
      workspaceId: 'ws-biz',
      operationId: 'biz-1',
      metric: 'concurrentTasks',
      amount: 2,
      windowKey: 'live',
    });
    expect(first.allowed).toBe(true);
    if (first.allowed) {
      expect(first.effectiveLimit).toBe(2);
    }

    const denied = await quotaService.reserve({
      workspaceId: 'ws-biz',
      operationId: 'biz-2',
      metric: 'concurrentTasks',
      amount: 1,
      windowKey: 'live',
    });
    expect(denied.allowed).toBe(false);
    if (!denied.allowed) {
      expect(denied.statusCode).toBe(429);
      expect(denied.reason).toBe('global_safety_limit_exceeded');
    }
  });

  it('replays duplicate operationId idempotently without double charging', async () => {
    const first = await quotaService.reserve({
      workspaceId: 'ws-free',
      operationId: 'idem-1',
      metric: 'messagesPerDay',
      amount: 10,
      windowKey: '2026-12-14',
    });
    const replay = await quotaService.reserve({
      workspaceId: 'ws-free',
      operationId: 'idem-1',
      metric: 'messagesPerDay',
      amount: 10,
      windowKey: '2026-12-14',
    });

    expect(first.allowed).toBe(true);
    expect(replay.allowed).toBe(true);
    if (replay.allowed) {
      expect(replay.idempotentReplay).toBe(true);
      expect(replay.usedAfter).toBe(10);
    }
  });

  it('finalizes actual usage and refunds unused reserved units', async () => {
    await quotaService.reserve({
      workspaceId: 'ws-free',
      operationId: 'fin-1',
      metric: 'aiTasksPerDay',
      amount: 10,
      windowKey: '2026-12-14',
    });

    await quotaService.finalize('ws-free', 'fin-1', 4);
    expect(repo.getUsage('ws-free', 'aiTasksPerDay', '2026-12-14')).toBe(4);
  });

  it('reclaims expired reservations and releases usage', async () => {
    await quotaService.reserve({
      workspaceId: 'ws-free',
      operationId: 'exp-1',
      metric: 'concurrentTasks',
      amount: 1,
      windowKey: 'live',
      nowMs: 1000,
      leaseDurationMs: 500,
    });

    const expiredCount = quotaService.expireStaleReservations(2000);
    expect(expiredCount).toBe(1);
    expect(repo.getUsage('ws-free', 'concurrentTasks', 'live')).toBe(0);
  });

  it('fails closed on inactive subscriptions and validates state transitions', async () => {
    repo.saveWorkspaceSubscription({
      workspaceId: 'ws-paused',
      planCode: 'pro',
      planVersion: 1,
      status: 'active',
      cancelAtPeriodEnd: false,
      currentPeriodStart: '2000-12-01T00:00:00.000Z',
      currentPeriodEnd: '2100-01-01T00:00:00.000Z',
    });

    expect(await quotaService.transitionStatus('ws-paused', 'expired')).toBe(
      true,
    );
    expect(await quotaService.transitionStatus('ws-paused', 'canceled')).toBe(
      false,
    );

    const denied = await quotaService.reserve({
      workspaceId: 'ws-paused',
      operationId: 'paused-1',
      metric: 'messagesPerDay',
      amount: 1,
      windowKey: '2026-12-14',
    });
    expect(denied.allowed).toBe(false);
    if (!denied.allowed) {
      expect(denied.statusCode).toBe(403);
      expect(denied.reason).toBe('subscription_inactive');
    }
  });

  const task = {
    workspaceId: 'one',
    operationId: 'same',
    windowKey: 'live',
    amount: 1,
    metric: 'concurrentTasks',
  } as const;

  it('admits only one parallel reservation per Free workspace', async () => {
    const results = await Promise.all([
      quotaService.reserve(task),
      quotaService.reserve({ ...task, operationId: 'different' }),
    ]);
    expect(results.filter((r) => r.allowed)).toHaveLength(1);
    expect(repo.getGlobalUsage(task.metric)).toBe(1);
  });

  it('scopes retries and settlement to the workspace, while sharing global slots', async () => {
    const results = await Promise.all(
      ['one', 'two', 'three'].map((workspaceId) =>
        quotaService.reserve({ ...task, workspaceId }),
      ),
    );
    expect(results.map((r) => r.allowed)).toEqual([true, true, false]);
    expect(await quotaService.refund('three', 'same')).toBeNull();
    expect(await quotaService.reserve({ ...task, amount: 2 })).toMatchObject({
      reason: 'operation_conflict',
    });
    await Promise.all([
      quotaService.finalize('one', 'same', 1),
      quotaService.refund('one', 'same'),
    ]);
    expect(repo.getGlobalUsage(task.metric)).toBe(1);
    expect(repo.getUsage('two', task.metric, 'live')).toBe(1);
    expect(await quotaService.reserve(task)).toMatchObject({
      reason: 'reservation_closed',
    });
    expect(
      (await quotaService.reserve({ ...task, workspaceId: 'three' })).allowed,
    ).toBe(true);
  });

  it('counts reserved and finalized storage globally, refunding only unused units', async () => {
    const service = new QuotaService(
      repo,
      createMockConfig({ GLOBAL_LIVE_STORAGE_BUDGET_MIB: 64 }),
    );
    const upload = {
      ...task,
      metric: 'attachmentStorageMiB',
      amount: 40,
    } as const;
    const other = { ...upload, workspaceId: 'two' };
    expect((await service.reserve(upload)).allowed).toBe(true);
    expect(await service.reserve(other)).toMatchObject({
      reason: 'global_safety_limit_exceeded',
    });
    await service.finalize('one', 'same', 24);
    expect((await service.reserve(other)).allowed).toBe(true);
    await service.refund('two', 'same');
    await service.refund('two', 'same');
    expect(repo.getGlobalUsage(upload.metric)).toBe(24);
    expect(await service.reserve(other)).toMatchObject({
      reason: 'reservation_closed',
    });
  });

  it('rejects late completion and never reopens an expired operation', async () => {
    await quotaService.reserve({ ...task, nowMs: 1, leaseDurationMs: 2 });
    expect(await quotaService.finalize('one', 'same', 1, 3)).toMatchObject({
      status: 'expired',
    });
    expect(await quotaService.reserve(task)).toMatchObject({
      reason: 'reservation_closed',
    });
    expect(quotaService.expireStaleReservations()).toBe(0);
    expect(repo.getGlobalUsage(task.metric)).toBe(0);
  });

  it('keeps global capacity at two for a burst across 100 workspaces and releases failed work once', async () => {
    const results = await Promise.all(
      Array.from({ length: 100 }, (_, i) =>
        quotaService.reserve({ ...task, workspaceId: 'workspace-' + i }),
      ),
    );
    expect(results.filter((r) => r.allowed)).toHaveLength(2);
    expect(
      results.filter((r) => !r.allowed && r.statusCode === 429),
    ).toHaveLength(98);
    await expect(
      quotaService.finalize('workspace-0', task.operationId, -1),
    ).rejects.toThrow();
    expect(repo.getGlobalUsage(task.metric)).toBe(2);
    await Promise.all(
      [0, 0, 1, 1].map((i) =>
        quotaService.refund('workspace-' + i, task.operationId),
      ),
    );
    expect(repo.getGlobalUsage(task.metric)).toBe(0);
  });

  it('rejects invalid units and alternative live windows before changing counters', async () => {
    for (const invalid of [
      { workspaceId: ' ' },
      { operationId: '' },
      { leaseDurationMs: -10 },
      { nowMs: -1 },
      { metric: 'constructor' },
    ]) {
      expect(
        await quotaService.reserve({ ...task, ...invalid } as typeof task),
      ).toMatchObject({ statusCode: 400 });
    }
    for (const amount of [NaN, 0, -1, Infinity, 0.5]) {
      expect(await quotaService.reserve({ ...task, amount })).toMatchObject({
        statusCode: 400,
      });
    }
    expect(
      await quotaService.reserve({ ...task, windowKey: 'other' }),
    ).toMatchObject({ statusCode: 400 });
    expect(repo.getGlobalUsage(task.metric)).toBe(0);
  });
});
