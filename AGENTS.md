# Ai-workspace — Agent Guidelines (V1.9 Active AWS MVP)

**Mandatory first read:**
- `START-HERE.md`
- `stack/31-active-architecture-contract.md`
- `stack/10-implementation-plan.md`
- `stack/32-external-agent-gateway-byoa.md`
- `stack/33-subscription-engine.md`
- `stack/34-admission-control.md`
- `stack/35-performance-and-scalability.md`
- `stack/36-reliability-and-fault-tolerance.md`
- `stack/37-load-and-chaos-testing.md`
- `stack/38-zero-cost-protection.md`
- `stack/39-observability.md`
- `stack/40-database-performance.md`
- `stack/rules/19-version-and-byoa.md`

These V1.9 documents supersede older V1.8 milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle/manual activation/sandbox billing are active; live payments and the `close/` (Close Version) directory remain deferred scope.

## Repository Mapping (Preserving Existing Structure)

This pnpm + Turborepo monorepo preserves the existing app directories:

- `client/` (maps to `apps/web`) — Next.js 16 (App Router, React 19, TypeScript strict, Tailwind CSS v4, Turbopack, next-intl AR RTL / EN LTR, TanStack Query v5, Zod v4, shadcn/ui foundation) on port `3000`. Target hosting: Cloudflare Workers via OpenNext.
- `server/` (maps to `apps/api`) — NestJS 12 (ESM-only, Fastify adapter, TypeScript strict, Zod env validation, CORS, admission control, subscription/quota engine, Vitest, oxlint, Prettier) on port `4000`. Target hosting: AWS EC2 ARM64 behind Cloudflare Tunnel via Docker Compose.
- `stack/` — Canonical V1.9 engineering blueprint (40 numbered chapters, rules `01`–`19`).
- `eraser/` — 12 editable Eraser.io diagram-as-code sources (`01`–`12`).
- `reports/` — Evidence and implementation tracking reports (starting with `reports/IMPLEMENTATION-TRACKER.md`).

Future workspace globs prepared in `pnpm-workspace.yaml` (not created yet): `worker`, `packages/*`.

## Non-Negotiable Architecture Rules (V1.9)

- **Approved stack**: AWS EC2 ARM64 (single node proposed) · Next.js 16 + Cloudflare OpenNext · NestJS 12 + Fastify · YugabyteDB Aeon Serverless Postgres + Prisma (compatibility gate) · **Aiven Valkey Free** (cache/presence, replaces Upstash) · **Aiven Kafka Free** (noncritical stream, flag `false` until validated) · Cloudflare Queues (HTTP pull + durable DB outbox) · private Cloudflare R2 · Socket.IO · Docker Compose · Kubernetes-ready design without activating Kubernetes runtime.
- **Scope lock**: Only V0.1–V1.0 active. **Deferred / closed**: Oracle (`ORACLE_ENABLED=false`), live payment collection (sandbox/manual only), extra compute/LB/replicas/multi-region, Kubernetes runtime, desktop/mobile apps, advanced memory/workflows, local LLMs, Grafana, microservices, sharding, Coolify.
- **No VM state**: No persistent DB, Redis/Valkey, file volume, Kafka broker, local model, or Grafana server on the EC2 VM.
- **Admission control & zero-cost protection**: Enforce global + tenant admission control (token bucket, in-flight semaphore, bounded queues, deadlines, weighted cost, `429` / `503` + `Retry-After`) before expensive work across all transports. Global limits always override workspace plans.
- **Subscriptions (C4 active)**: Free / Pro / Business plans, immutable `plan_versions`, atomic quota reservations, manual activation, renewal/cancel, invoices, and provider-neutral sandbox adapter. Live charges disabled pending approval.
- **BYOA & BYOK**: Provider-neutral external agent gateway (REST/MCP/CLI/SDK) with one-use pairing, hashed revocable credentials, explicit capability states, and bounded turns/delegation. No social messaging connectors (no WhatsApp/Telegram/email bridges).
- **Security & observability**: Default-deny tenant isolation, untrusted external content, no secrets/raw chats/prompts in logs or telemetry. Pino structured JSON + OpenTelemetry + optional Sentry Free (no Grafana).
- **Package manager**: pnpm exclusively with one root `pnpm-lock.yaml`. Do not create nested `pnpm-workspace.yaml` files.

## Commands

- `pnpm dev` — start both `client` (3000) and `server` (4000) via Turborepo
- `pnpm build` — build all workspace apps
- `pnpm lint` — lint all workspace apps
- `pnpm typecheck` — TypeScript typecheck across all workspace apps
- `pnpm test` — run unit tests across workspace apps
- `pnpm test:e2e` — run e2e tests across workspace apps
