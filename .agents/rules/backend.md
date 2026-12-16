---
trigger: glob
globs: "server/**/*, worker/**/*"
description: "Synvora V2.2 NestJS 12 Fastify ESM, admission control, atomic 2-agent Free cap, event-driven outbox, DB, queues, and observability"
---

# Backend & Worker Rules (`server/`, `worker/`)

Canonical sources: `server/AGENTS.md`, `stack/02-target-architecture.md`, `stack/32-external-agent-gateway-byoa.md` through `stack/44-platform-staff-and-hierarchical-quotas.md`, `stack/rules/03-backend-database.md`, `15-saas-entitlements-and-billing.md`, `18-free-first-data-and-resilience.md`, `20-performance.md` through `29-platform-staff-and-quotas.md`.

- **Runtime & ESM**: NestJS 12 **ESM-only** (`"type": "module"`) with `@nestjs/platform-fastify`. Relative imports end in `.js`; use `import.meta.dirname` (not `__dirname`) and Vitest (`vi.fn()`). Validate env vars with Zod at startup and fail fast. Keep AI inference strictly outside EC2.
- **Architecture & Docs**: Modular monolith owning domain writes and authorization. Complex modules use `domain/`, `application/`, `infrastructure/`, `presentation/` (Ports & Adapters); keep simple modules minimal. Include `enableShutdownHooks()`, split `/health/live` vs `/health/ready`, and keep Swagger + Scalar (`/api-docs`, `/reference`, `/openapi.json`) dev/protected.
- **Admission control (`34`, `39`, `43`)**: Enforce before expensive work across REST/Socket.IO/MCP/webhooks/workers: bounded token buckets (TTL + capacity cap, never unbounded maps), global in-flight semaphore (`25` max launch), request body limit (`1 MiB`), deadline (`15s`), weighted endpoint cost, and pressure states (`NORMAL`/`ELEVATED`/`OVERLOAD`/`CRITICAL` with hysteresis). Return `429` for quota/rate and `503` for overload with `Retry-After`.
- **Subscriptions & quotas (`33`, `44`)**: Free/Pro/Business plans with immutable `plan_versions`, state machine (`trialing`, `active`, `past_due`, `canceled`, `expired`, `cancel_at_period_end`), atomic reservations (`reserve → finalize/refund/expire`) with unique `operationId`. **Free accounts allow at most `2` agents in total across BYOK and BYOA and across all owned workspaces**, enforced atomically under concurrency. **Global safety limits always override workspace tiers.** Retain data on downgrade; live charges disabled.
- **DB, cache, queues & Kafka (`35`, `36`, `40`)**: API pool default `3`, combined maximum `5`. Follow chapter 40 for separate runtime and migration TLS profiles. Use short transactions with **no network calls inside DB locks**; composite tenant-scoped indexes, cursor pagination + delta sync, never send entire conversation history to agents, stream authorized files/responses without unbounded buffering, atomic message/outbox writes, fenced leases. Aiven Valkey is non-authoritative cache/presence (`32 MiB` LRU fallback at launch). Aiven Kafka (`KAFKA_ENABLED=false` until gated) is noncritical and never inline in chat/subscriptions. Cloudflare Queues HTTP pull ACK only after durable commit.
- **Observability (`39`)**: Structured Pino JSON + OpenTelemetry + optional Sentry Free (no Grafana). Never log raw chats, prompts, secrets, or tokens.
