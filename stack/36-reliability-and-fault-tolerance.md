# 36 — Durable work and failure recovery
DB transaction creates message/task and outbox record together. Per-destination delivery state, unique event identity, minimal references, bounded backlog. Cloudflare Queues HTTP pull is job delivery; Kafka is noncritical domain stream, never task execution dependency. Do not publish all actions to both. ACK queue only after durable outcome commit; expired queue items reconstructed from DB. Job claim uses lease deadline, heartbeat and monotonic fencing; stale workers cannot commit. External side effects and signed wake-up webhooks (SSRF-guarded) require provider idempotency or reconciliation of unknown outcomes before retry. Coalesce consecutive messages, skip LLM calls when no relevant work exists, prevent infinite reply loops, and fall back to bounded adaptive polling only when required. Bounded retries/backoff+jitter, terminal DLQ record, controlled replay. Avoid losing accepted work; reject new work and stream without unbounded buffering before durable backlog/storage exhaustion.

Aiven Kafka integration active scope after verified free tier, region, TLS, client and load tests. Runtime flag off until gate. Proposed five topics: chat.events, agent.events, task.events, workspace.events, system.events; up to two partitions each if plan allows. Key by authorized aggregate/room for required per-key ordering, versioned envelopes with event_id, tenant_id, aggregate_id, sequence, type, schema_version, occurred_at and minimal reference. Batch/compress where measured; 175 KiB/s provisional ingress and total egress, bounded producer buffer and consumer lag. Consumer dedup durable by destination/event, commit offset after durable processing. At-least-once; no exactly-once external effect claim. Reconcile expired retention from durable domain records. Kafka unavailable: keep pending noncritical events, circuit breaker, pause optional production before backlog cap; chat via DB+Socket.IO.

| Failure | Response |
|---|---|
| Valkey | drop ephemeral events, bounded authorized DB fallback |
| Kafka | durable pending outbox and controlled replay |
| Queues | durable job state; bounded recovery scanner; no new optional work when saturated |
| DB | fail closed for writes/auth-dependent reads; no false ACK |
| R2 | stop new uploads, reconcile pending objects |
| AI runtime / webhook | timeout/cancel, bounded retry, SSRF check on wake-up URLs, per-endpoint breaker, no unapproved model fallback |
| EC2 | restart or restore from tested backup on approved compute; no HA claim |

Compose health checks and restart policy; unhealthy-but-running requires a bounded health-based supervisor/rollback, not restart policy alone. Graceful shutdown: readiness false, stop admissions/claims, drain bounded requests, release/recover leases, flush capped logs. CI build immutable ARM image, test, deploy health check and explicit rollback on approval; compatible migrations and backup. Restore test, recovery record and independent encrypted backup subject to verified free capacity. Single EC2 and shared Cloudflare failure domain remain.

Public landing and simulated demo must remain independent of EC2/DB/cache/brokers; test origin loss. Follow chapter 43 launch profile and degrade optional work first. No absolute uptime claim.
