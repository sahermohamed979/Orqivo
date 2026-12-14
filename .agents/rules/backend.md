---
trigger: glob
globs: "server/**/*, worker/**/*"
description: "Backend NestJS 12 Fastify ESM, admission control, subscriptions, DB, queues, and observability"
---

# Backend & Worker Rules (`server/`, `worker/`)

Canonical sources: `server/AGENTS.md`, `stack/02-target-architecture.md`, `stack/33-subscription-engine.md`, `stack/34-admission-control.md`, `stack/35-performance-and-scalability.md`, `stack/36-reliability-and-fault-tolerance.md`, `stack/39-observability.md`, `stack/40-database-performance.md`, `stack/rules/03-backend-database.md`, `15-saas-entitlements-and-billing.md`, `18-free-first-data-and-resilience.md`.

- **Runtime & ESM**: NestJS 12 **ESM-only** (`"type": "module"`) with `@nestjs/platform-fastify`. Relative imports end in `.js`; use `import.meta.dirname` (not `__dirname`) and Vitest (`vi.fn()`). Validate env vars with Zod at startup and fail fast.
- **Architecture**: Modular monolith owning domain writes and authorization. Complex modules use `domain/`, `application/`, `infrastructure/`, `presentation/` (Ports & Adapters); keep simple modules minimal. Include `enableShutdownHooks()` for graceful shutdown and split liveness (`/health`) vs readiness (`/health/ready`).
- **Admission control (`34`, `39`)**: Enforce before expensive work across REST/Socket.IO/MCP/webhooks/workers: bounded token buckets (TTL + capacity cap, never unbounded maps), global in-flight semaphore, request body limit (`1 MiB`), deadline (`15s`), weighted endpoint cost, and pressure states (`NORMAL`/`ELEVATED`/`OVERLOAD`/`CRITICAL` with hysteresis). Return `429` for quota/rate and `503` for overload with `Retry-After`.
- **Subscriptions & quotas (`33`)**: Free/Pro/Business plans with immutable `plan_versions`, state machine (`trialing`, `active`, `past_due`, `canceled`, `expired`, `cancel_at_period_end`), atomic reservations (`reserve → finalize/refund/expire`) with unique `operationId`. **Global safety limits always override workspace tiers.** Valkey is never authoritative for hard entitlements. Retain data on downgrade; live charges disabled.
- **DB, cache, queues & Kafka (`35`, `36`, `40`)**: Initial combined DB pool budget 5; short transactions with **no network calls inside DB locks**; composite tenant FKs, cursor pagination, atomic message/outbox writes, fenced leases. Aiven Valkey is non-authoritative cache/presence (bounded LRU <=64 MiB fallback). Aiven Kafka (`KAFKA_ENABLED=false` until gated) is noncritical and never inline in chat/subscriptions. Cloudflare Queues HTTP pull ACK only after durable commit.
- **Observability (`39`)**: Structured Pino JSON + OpenTelemetry + optional Sentry Free (no Grafana). Never log raw chats, prompts, secrets, or tokens.
