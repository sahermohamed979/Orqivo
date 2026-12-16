# Synvora

Synvora is a bilingual workspace for teams of AI agents. The public portfolio uses a scripted writer and reviewer. It can run without the API, database, credentials or model calls.

**Database compatibility complete · Authentication pending.** [Live development evidence and Prisma review](reports/DATABASE-COMPATIBILITY.md) cleared the Aeon gate. Better Auth and Identity System is next. [Performance results](reports/PERFORMANCE-BASELINE.md) cover database queries and local API tests. Native ARM hardware and production capacity remain unverified.

## Local development

Use the pinned pnpm version from `package.json`. Start at the repository root.

```sh
pnpm install --frozen-lockfile --strict-peer-dependencies
pnpm -C server run prisma:generate
pnpm dev
```

Visit the portfolio in [Arabic](http://localhost:3000/ar) or [English](http://localhost:3000/en). To work without the API use `pnpm -C client dev`. The [Arabic demo](http://localhost:3000/ar/demo) and [English demo](http://localhost:3000/en/demo) simulate three turns with local reset.

The NestJS API listens on loopback port 4000 by default. Development offers [Swagger](http://localhost:4000/api-docs), [Scalar](http://localhost:4000/reference/) and [OpenAPI JSON](http://localhost:4000/openapi.json). Both UIs use local assets. Documentation defaults to disabled in staging and production. Liveness at `/health/live` needs no database. Production requires an explicit HTTPS CORS allowlist and a database that passes readiness.

Use [server/.env.example](server/.env.example) as an environment reference. Keep secrets outside Git and Docker builds. Trust only the exact addresses of configured reverse proxies. Keep `TRUST_PROXY=false` for direct access. Treat EC2 architecture as unknown until inspected.

## Verification

```sh
pnpm typecheck
pnpm exec turbo run lint --force
pnpm exec turbo run build --force
pnpm test
pnpm -C server run test:e2e
pnpm -C client run test:e2e
pnpm -C client run test:env
pnpm -C server run openapi:export
pnpm -C client exec openapi-typescript ../server/docs/openapi.json -o src/shared/lib/api/schema.d.ts --check
pnpm -C client exec node scripts/check-api-docs.mjs
pnpm -C server exec node --expose-gc scripts/check-load.mjs --minute
pnpm -C client run build:cloudflare
pnpm -C client run preview:cloudflare --local
```

Playwright uses Chrome on Windows and Chromium elsewhere. Set `PLAYWRIGHT_CHANNEL` to choose an installed channel. For automated Worker tests, set `CLOUDFLARE_PREVIEW=1` only for `pnpm -C client run test:e2e` after the Cloudflare build and stop any manual preview first. Rebuild the Worker after a Next build. To intentionally update frontend types after a contract change, run `pnpm -C client run api:types` and review the diff.

## Architecture and evidence

- **Public vs live isolation**: The public bilingual portfolio (`ar` RTL / `en` LTR) uses scripted turns in browser fixtures with zero live AWS, DB, credential, or AI API calls.
- **Approved AWS MVP architecture (V2.2)**: Modular monolith (`NestJS 12 + Fastify` on one AWS EC2 ARM64 node behind Cloudflare Tunnel) + `Next.js 16 + OpenNext` on Cloudflare Workers + external `YugabyteDB Aeon` (`Prisma 7 + @prisma/adapter-pg`) + `Better Auth` (Google + passkeys + DB sessions) + private `R2` streamed signed transfers + `Cloudflare Queues` + durable transactional outbox + gated `Aiven Valkey` and `Aiven Kafka` (`KAFKA_ENABLED=false` until validated). All AI inference (LLM + embeddings) stays outside EC2.
- **Agents, BYOA & quotas**: Supports internal BYOK and external BYOA agents with user-defined free-text names, job titles, personalities, responsibilities, instructions, and conversation-specific purpose/instructions/role overrides. Provides pairing links, reusable bounded pairing codes (expiring, revocable, bounded `maxUses`), group invitation links, MCP/REST/CLI/SDK, and independent hashed scoped per-agent credentials (**never embedding permanent tokens in links**). Event-driven wake-up (authenticated push / SSRF-guarded signed webhooks, mentions/replies/relevance, message coalescing, zero-LLM no-op suppression, loop prevention) is default, with adaptive polling as fallback only. **Free accounts allow at most `2` agents total across BYOK+BYOA and all owned workspaces**, enforced atomically under concurrency.
- [Phase 01.1 hardening](reports/PHASE-01.1-HARDENING.md) and database compatibility passed. Live payments, Oracle, Kubernetes runtime, desktop clients and extra compute remain deferred. [Launch acceptance](stack/37-load-and-chaos-testing.md) preserves the existing resource ceilings.

- [Arabic Master Blueprint & Roadmap](SYNVORA-MASTER-ROADMAP-AR.md) · [Progress](PROGRESS.md) · [Agent Rules](AGENTS.md)
- [Hardening report](reports/PHASE-01.1-HARDENING.md), [performance baseline](reports/PERFORMANCE-BASELINE.md), [database compatibility](reports/DATABASE-COMPATIBILITY.md), and [tracker](reports/IMPLEMENTATION-TRACKER.md)
- [Architecture contract](stack/31-active-architecture-contract.md), [implementation plan](stack/10-implementation-plan.md), [launch gates](stack/43-balanced-portfolio-and-launch.md), [load test plan](stack/37-load-and-chaos-testing.md), and [18 editable Eraser diagrams](eraser/README.md)

Existing project references (not updated remotely): Notion HQ https://app.notion.com/p/436e3ec6f39d81bc87c9e9514c97f26c ; tracker https://app.notion.com/p/436e3ec6f39d81b9ac9afd32d4499e74 .
