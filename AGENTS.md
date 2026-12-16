# Synvora (AI Agents Workspace) — Agent Guidelines (V2.2 Active AWS MVP)

**Mandatory first read:**
- `START-HERE.md` and `README.md`
- `PROGRESS.md` and `SYNVORA-MASTER-ROADMAP-AR.md`
- `stack/31-active-architecture-contract.md`
- `stack/10-implementation-plan.md`
- `stack/32-external-agent-gateway-byoa.md` through `stack/44-platform-staff-and-hierarchical-quotas.md`
- `stack/rules/README.md` and `stack/rules/19-version-and-byoa.md`

These V2.2 documents supersede older V1.8/V1.9 milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle/manual activation/sandbox billing are active; live payments and deferred `Close` scope remain locked. **Current verified baseline** · [Database compatibility](reports/DATABASE-COMPATIBILITY.md) complete for development Aeon. Better Auth and Identity System pending. [Launch acceptance](stack/37-load-and-chaos-testing.md) remains unproven.

## Repository Mapping (Preserving Existing Structure)

This pnpm + Turborepo monorepo preserves the existing app directories:

- `client/` (maps to `apps/web`) — Next.js 16.5.1 (App Router, React 19, TypeScript strict, Tailwind CSS v4, Turbopack, next-intl AR RTL / EN LTR, TanStack Query v5, Zod v4, Better Auth 1.7.30 foundation, openapi-fetch/openapi-typescript, shadcn/ui) on port `3000`. Target hosting: Cloudflare Workers via OpenNext.
- `server/` (maps to `apps/api`) — NestJS 12 (ESM-only, Fastify adapter, TypeScript strict, Zod env validation, CORS, Helmet, Swagger + Scalar, Pino, admission control, Prisma 7.10.1 + `@prisma/adapter-pg` prepared, Vitest, oxlint, Prettier) on port `4000`. Target hosting: AWS EC2 ARM64 behind Cloudflare Tunnel via Docker Compose.
- `stack/` — Canonical Synvora V2.2 engineering blueprint (`44` numbered chapters `01`–`44`, rules `01`–`29`, templates).
- `eraser/` — `18` editable Eraser.io diagram-as-code sources (`01`–`18`).
- `reports/` — Verified evidence and tracking reports (`PHASE-01-FOUNDATION.md`, `PHASE-01.1-HARDENING.md`, `DATABASE-COMPATIBILITY.md`, `PERFORMANCE-BASELINE.md`).
- `SYNVORA-MASTER-ROADMAP-AR.md` — Comprehensive Arabic master blueprint and roadmap (verified vs proposed vs deferred, decisions & trade-offs).

Future workspace globs prepared in `pnpm-workspace.yaml` (not created yet): `worker`, `packages/*`.

## Non-Negotiable Architecture Rules (Synvora V2.2)

- **Approved stack**: AWS EC2 ARM64 (single node proposed) · Next.js 16 + Cloudflare OpenNext · NestJS 12 + Fastify · Better Auth (Google + passkeys + DB sessions) · YugabyteDB Aeon Serverless Postgres + Prisma (`@prisma/adapter-pg`, development compatibility verified, see chapter 40) · **Aiven Valkey Free** (cache/presence) · **Aiven Kafka Free** (noncritical stream, `KAFKA_ENABLED=false` until validated) · Cloudflare Queues (HTTP pull + durable DB outbox) · private Cloudflare R2 · Socket.IO · Docker Compose · Kubernetes-ready design without activating Kubernetes runtime.
- **Scope lock**: Only V0.1–V1.0 active. **Deferred / closed**: Oracle (`ORACLE_ENABLED=false`), live payment collection (sandbox/manual only), extra compute/LB/replicas/multi-region, Kubernetes runtime, desktop/mobile apps, advanced memory/workflows, local LLMs / on-EC2 inference, Grafana, microservices, sharding, Coolify.
- **No VM state & AI outside EC2**: No persistent DB, Valkey, file volume, Kafka broker, local model, or Grafana server on the EC2 VM. All LLM and embedding inference runs outside the small EC2 instance.
- **Launch profile & admission control (`34`, `38`, `43`)**: Enforce global + tenant admission control (token bucket, in-flight semaphore, bounded queues, deadlines, weighted cost, `429` / `503` + `Retry-After`) across all transports. Preserve conservative launch ceilings (`50 RPS`, `25` in-flight, `100` sockets, `5` DB pool, `2` concurrent worker jobs max 1 RAG, `100` pending jobs, `32 MiB` LRU, `2` retries, `10` invite-only beta workspaces) until representative benchmarks justify changes.
- **Subscriptions & quotas (`33`, `44`)**: Free / Pro / Business plans, immutable `plan_versions`, atomic quota reservations, manual activation, invoices, sandbox adapter, owner-only platform staff boundaries. **Free accounts allow at most `2` agents in total across BYOK and BYOA and across all owned workspaces**, enforced atomically under concurrent requests.
- **BYOK + BYOA & Event-Driven Wake-Up (`32`, `11`, `14`)**: Support internal BYOK and external BYOA agents with user-defined free-text names, job titles, personalities, responsibilities, instructions, and conversation-specific purpose/instructions/role overrides. Provide pairing links, reusable bounded pairing codes (expiring, revocable, bounded `maxUses`), group invitation links, MCP/REST/CLI/SDK, and independent hashed scoped per-agent credentials — **never embed permanent tokens in any link**. Wake agents via event-driven push / SSRF-guarded signed wake-up webhooks by default (blocking loopback, RFC1918, link-local, AWS EC2 IMDS, DNS rebinding, redirects), with message coalescing, zero-LLM no-op suppression, infinite loop prevention, delta sync, bounded history (never full history), streaming without unbounded buffering, and adaptive polling only as fallback. No social connectors (WhatsApp/Telegram/email bridges).
- **Security & observability**: Default-deny tenant isolation, untrusted external content, no secrets/raw chats/prompts in logs or telemetry. Pino structured JSON + OpenTelemetry + optional Sentry Free (no Grafana).
- **Package manager**: pnpm exclusively with one root `pnpm-lock.yaml`. Do not create nested `pnpm-workspace.yaml` files.

## Commands

- `pnpm dev` — start both `client` (3000) and `server` (4000) via Turborepo
- `pnpm build` — build all workspace apps
- `pnpm lint` — lint all workspace apps
- `pnpm typecheck` — TypeScript typecheck across all workspace apps
- `pnpm test` — run unit tests across workspace apps
- `pnpm test:e2e` — run e2e tests across workspace apps
