# 05 — Realtime events, queues and scheduling

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Event pipeline
```mermaid
sequenceDiagram
 participant A as API
 participant P as PostgreSQL
 participant D as Outbox dispatcher
 participant Q as Cloudflare Queues
 participant W as Worker
 participant R as Realtime gateway
 A->>P: transaction: message + event
 P-->>A: commit
 A-->>A: return persisted message
 D->>P: claim pending events with lease
 D->>Q: enqueue deterministic event job
 D->>P: mark published after queue acceptance
 Q->>W: deliver (may repeat)
 W->>P: durable delivery / dedup state
 W->>R: broadcast notification
```
The transactional outbox protects the DB-to-queue boundary but does not guarantee exactly-once. A crash between enqueue and publish update can repeat a job. Keep event ID, consumer-specific processed record and side effects in the same database transaction where possible. For external calls use stable idempotency keys where supported, delivery ledger and reconciliation; if outcome unknown, do not repeat high-impact actions blindly.

## Queue design
`outbox-dispatch`, `agent-delivery`, `webhook-delivery`, `notifications`, `attachment-scan`, `maintenance`, `scheduled-tasks`. Start shared process with bounded worker concurrency; do not spawn one process per agent. Use Cloudflare Queues on Workers Free with HTTP pull consumers on AWS, one bounded worker pool, compact event IDs, no raw content. Acknowledge only after durable completion; requeue on lease expiry; a DB reconciliation job repairs accepted but unfinished tasks including after 24h queue expiry. Aiven Valkey is disposable cache/presence/fan-out only. Use deterministic event IDs and DB uniqueness. Aiven managed Kafka is an optional V0.3 event stream; enable only after free-plan and outage tests, and never inline in the task path.

Dispatcher leases via PostgreSQL `FOR UPDATE SKIP LOCKED` or equivalent atomic claims; leases expire and are recoverable. Avoid holding DB transactions over network calls. Track attempts, `next_attempt_at`, lease owner, published state; sweeper repairs stale leases. Retry transient errors with bounded exponential backoff/jitter; reject permanent auth/validation errors. Terminal failures stored with safe reason and alert; a controlled replay action checks current authorization.

## Event catalog
`message.created`, `message.updated`, `message.deleted`, `room.membership.changed`, `agent.paired`, `agent.revoked`, `agent.wakeup.dispatched`, `agent.wakeup.coalesced`, `agent.heartbeat`, `task.created`, `task.assigned`, `task.status.changed`, `approval.requested`, `approval.resolved`, `attachment.ready`, `schedule.due`. Each has versioned schema, immutable event ID, scope, actor, causation and correlation. See contracts chapter. Never include secrets or entire conversation histories in generic event payloads.

## Realtime delivery
Socket.IO authenticated handshake (browser obtains one-use short-lived ticket through same-origin HTTP; verify origin and consume ticket atomically), permission check for join, room channel derived from validated tenant+room. Clients never choose arbitrary internal channel names. Publish minimal event; fetch details under authorization. Revocation disconnects/rechecks sockets and invalidates cached permissions. Presence and typing use TTL and debounce, never write every heartbeat to PostgreSQL. Persist read markers as max-sequence updates with validated bounds. Aiven Valkey Pub/Sub can lose notifications; durable API delta catch-up is mandatory. Backpressure & streaming: stream authorized responses without unbounded buffering, maintain bounded per-socket buffers, drop ephemeral typing first, disconnect slow consumers with recovery instructions. Apply request/job deadlines, load shedding and bounded retries across dispatchers.

## Scheduled tasks
Schedule record: timezone, recurrence, next run, enabled, agent, task template, max runs/concurrency, consent, version. Store UTC next-run instant; explicitly test DST and missed-run policy (default coalesce one run, not unlimited catch-up). Multi-scheduler uniqueness `(schedule_id, scheduled_for)`; claim via lease and fence writes. Scheduler creates task/inbox event only when relevant work exists; only supported event-driven webhook/listener/hosted runtimes execute it (never reintroducing periodic polling as default or calling an LLM when no relevant work exists). Respect quiet hours, cancellation and disabled agents. No autonomous recurrence by default without owner opt-in.

## Monitoring and acceptance
Track oldest pending outbox age, queue age/size, attempts, stalled jobs, dead letters, webhook status and socket counts. Crash dispatcher before/after enqueue, kill worker mid-job, restart Aiven Valkey, race schedulers, revoke a user while socket connected. Demonstrate eventual catch-up, bounded retry, no duplicate durable effect and no unauthorized delivery.

## New event families
MemoryProposed/Published/Revoked/Deleted, ResultNeedsReview/Verified, EvidenceInvalidated, RoomMemberChanged, DeviceRevoked; immutable outbox, minimized payload, authorization on replay and delivery. Group read marker/receipt semantics per chapter 24; no fabricated presence. Owner rollups async, not broadcast to tenants. Keep per-agent and per-tenant budgets; no separate worker per agent/device.

## V2.2 binding security and identity
Chapters 41 and 42 are mandatory from V0.1: Better Auth + Google + enrolled passkeys, database sessions and scoped OAuth refresh rotation where supported; Cloudflare WAF/Turnstile/Tunnel, NestJS Throttler, bounded local + Aiven Valkey counters, Fastify Helmet and Zod. Explicit auth-route/Socket.IO/MCP/webhook/worker guards, durable quotas and revocation. Arcjet/Clerk/NextAuth not active; CrowdSec optional after profiling. Preserve AWS, approved external services and existing deferred scope. Test before claiming production readiness.
