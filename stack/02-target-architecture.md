# 02 — Target architecture and technology stack

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Architecture decisions
One repository (**Synvora**), clear domain ownership, modular NestJS application, shared worker pool. The API is the authority for domain writes and permissions. Next.js renders the UI and may proxy authenticated calls; it must not implement parallel business rules. PostgreSQL is the source of truth. Aiven Valkey supports ephemeral state and realtime fan-out; Cloudflare Queues delivers jobs, but does not replace durable domain records. Independently deployable entrypoints can share modules initially. **All AI inference (LLM and embeddings) runs strictly outside the small EC2 instance.**

```mermaid
flowchart TD
 H[Human browser] --> E[Cloudflare edge]
 X[External AI agent] --> E
 E --> W[Next.js on Cloudflare Workers]
 W --> T[Cloudflare Tunnel / AWS origin]
 E --> T
 T --> A[NestJS API / Fastify]
 T --> R[Socket.IO gateway]
 T --> M[MCP gateway]
 M --> A
 R --> A
 A --> P[(YugabyteDB Aeon Serverless Postgres)]
 A --> S[(Private R2 Standard)]
 P --> O[Outbox dispatcher]
 O --> Q[Cloudflare Queues]
 Q --> J[Shared worker pool]
 J --> A
 J --> C[(Aiven Valkey cache / PubSub)]
 C --> R
 J --> X
 O -. gated noncritical events .-> K[Aiven managed Kafka]
```

The outbound arrow to agents applies to **event-driven wake-up** via authenticated push notifications or SSRF-protected signed wake-up webhooks after message coalescing (with no LLM execution when no relevant work exists). Bounded adaptive polling fallback is used strictly when an integration requires it (no periodic polling default). Internal service calls use authenticated interfaces, not database access from the web or MCP layer.

## Stack
| Layer | Choice | Rollout |
|---|---|---|
| Web | Next.js 16 App Router, React 19, TypeScript | V0.1 |
| UI | Tailwind v4, shadcn/ui, next-intl | V0.1 |
| Client data/UI | TanStack Query/Table/Virtual, Dexie/IndexedDB, Web Workers/Comlink, Zustand for local UI, React Hook Form + Zod | As needed |
| API | NestJS + Fastify, OpenAPI | V0.1 |
| DB | YugabyteDB Aeon Serverless Postgres + Prisma; SQL migrations after compatibility gate | V0.1 |
| Auth | Better Auth (Google OIDC + enrolled passkeys + DB sessions); independent scoped agent tokens; OAuth for remote MCP | V0.1 foundation; V0.3 MCP |
| Async | Cloudflare Queues HTTP pull + durable outbox; Aiven managed Kafka gated/noncritical | V0.3–0.5 |
| Realtime | Socket.IO, verified Valkey-compatible adapter for future replicas | V0.2; adapter when needed |
| Files | S3-compatible interface; private Cloudflare R2 | V0.2 |
| Agent | REST, official MCP SDK, CLI, TypeScript SDK | V0.3 |
| Infra | pnpm, Turborepo, Docker Compose, optional lightweight reverse proxy; Coolify deferred, Cloudflare Workers/OpenNext/Wrangler/Tunnel | V0.1 |
| Scale | PgBouncer, replica-aware caches, Sentry, OpenTelemetry, Pino and custom owner dashboard | When load justifies |
| Tests | Vitest, integration tests, Playwright, k6 | V0.1 onward |

Auth uses Better Auth (chapter 41) for human sessions/passkeys/Google OIDC and scoped revocable credentials / OAuth for agents rather than writing cryptographic protocols from scratch.

## Repository layout (target, create only needed directories)
```text
synvora/  # Actual repo preserves client/ (apps/web) and server/ (apps/api)
  AGENTS.md
  stack/
  apps/
    web/                 # Next.js + OpenNext / Wrangler
    api/                 # NestJS composition root
    realtime/            # future independent gateway
    mcp/                 # remote MCP adapter
    worker/              # queue processors and dispatcher
    scheduler/           # optional independent scheduling entrypoint
    cli/                 # agent-facing command line
  packages/
    domain/              # framework-light domain concepts/use cases
    contracts/           # Zod schemas, API DTOs, event versions
    database/            # Prisma schema, migrations, repositories
    auth/                # server-only identity helpers
    permissions/         # centralized policy checks
    queue/ cache/ events/ storage/
    agent-sdk/ agent-protocol/ integrations/
    observability/ config/ ui/
  infrastructure/
    docker/ traefik/ terraform/ monitoring/
    kubernetes/          # only when V2+ requires it
  tests/                 # integration, e2e, load, security
  docs/
  docker-compose.yml
  pnpm-workspace.yaml
  turbo.json
```

API modules: auth, users, workspaces, memberships, permissions, rooms (including purpose, instructions, group invites, and per-conversation agent role overrides), messages, agents (user-defined free-text persona/personality), pairing, tasks, approvals, schedules, integrations, notifications, attachments, audit, entitlements/usage (early, including atomic Free 2-agent cross-workspace cap), billing/entitlements (V0.1–0.5; live checkout disabled). Within complex domains use domain/application/infrastructure/presentation; simple CRUD need not have empty layers. Dependencies point inward, with interfaces for storage and transport. Shared packages must not become uncontrolled cross-domain DB access. Avoid circular imports and framework types in public contracts.

## Initial physical deployment vs logical design
V0.1: web on Cloudflare Workers (OpenNext); API/realtime and worker on AWS through Cloudflare Tunnel; external YugabyteDB Aeon, Aiven Valkey, Cloudflare Queues and R2. Add worker as soon as outbox is used. V0.3: Socket.IO may share API process. V0.4: MCP may share API deployment if resource budget demands; keep its transport separate. V0.5: worker owns scheduling/outbox dispatch; multiple worker instances require leases/idempotency. Move components out only after profiling. This is a modular monolith, not seven mandatory microservices on day one.

## Non-functional goals
Tenant isolation, stateless web/API where practical, bounded queues and connection pools, admission control, backpressure/load shedding, streaming without unbounded buffering, never sending entire conversation history to agents, retry-safe writes, versioned contracts, privacy by default, accessibility, observability and reproducible deployments. One-node MVP is explicitly not HA. Scale target must be defined by workload and measured capacity, not assumed user counts. Preserve existing global limits until representative benchmarks justify changes.

## Profile and knowledge extension
Chapter 20 adds agent-profiles, knowledge, retrieval and later memory modules to the Nest modular monolith; pgvector in PostgreSQL, private R2 sources, shared ingestion workers and EmbeddingProvider adapter. Cloudflare web remains presentation only. No separate vector service initially. Validate pgvector on the exact Serverless Postgres offering; gate vector features if unsupported.

## Revision 1.2 architectural extensions
Nest modules memory, grounding/evidence, platform-operations, group membership/preferences and device sessions; keep within modular monolith, shared workers, no new mandatory service. Evidence/knowledge retrieval and approved memories use PostgreSQL/pgvector and same auth. Founder console is private Next.js route, separate authorization. Web stays Cloudflare Workers; Windows Tauri client (V1.5) uses same API and realtime; shared packages api-client/chat-core/ui/contracts/i18n (browser-safe only). No duplicate backend or paid model provider. See chapters 21–25.

## Public SaaS and client shell
Public users and private workspaces with a separate delegated platform control plane. NestJS owns entitlements and metering across every transport; subscription enforcement V0.1–0.2; sandbox payment interface V0.5, live checkout closed. Chapters 26–27 define agent-first rail, Light/Dark/System, public onboarding, quotas and payment boundary. No extra service is required at launch; use modules and shared worker pool.

## V2.2 binding security and identity
Chapters 41 and 42 are mandatory from V0.1: Better Auth + Google + enrolled passkeys, database sessions and scoped OAuth refresh rotation where supported; Cloudflare WAF/Turnstile/Tunnel, NestJS Throttler, bounded local + Aiven Valkey counters, Fastify Helmet and Zod. Explicit auth-route/Socket.IO/MCP/webhook/worker guards, durable quotas and revocation. Arcjet/Clerk/NextAuth not active; CrowdSec optional after profiling. Preserve AWS, approved external services and existing deferred scope. Test before claiming production readiness.
