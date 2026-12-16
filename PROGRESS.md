# Synvora · V2.2 foundation

Updated 16 December 2026

## Database compatibility · COMPLETE

- **Verified on development Aeon by the project owner** · Live connectivity, separated roles, CA and hostname rejection on both paths, pool saturation, timeout and recovery, CRUD, constraints, rollback and atomic quota checks passed. pgvector 0.8.7 is available. Two migrations applied and only `_prisma_migrations` remains in `public`.
- **Verified locally** · [Prisma and backend checks](reports/DATABASE-COMPATIBILITY.md) passed, including 19 temporary config cases, 52 unit tests, 18 E2E tests, build, typecheck, clean lint and both dependency audits.
- **Performance** · [12.77 QPS sustained and 23.87 QPS short peak with pool 5](reports/PERFORMANCE-BASELINE.md). Default API pool 3, maximum 5 combined. No runtime limit changed.
- **Pending** · Better Auth and Identity System is next. Production capacity is unproven. [Launch acceptance](stack/37-load-and-chaos-testing.md) requires 100 active authenticated concurrent users for 30 minutes and a separate 100-request spike. Growth target 250.

## Historical Phase 01.1 · 15 December 2026

The local checks below preceded live database verification.

- **VERIFIED** · [Hardening evidence](reports/PHASE-01.1-HARDENING.md) covers 52 server and 7 client unit tests, 18 server integration tests and 3 Playwright scenarios. The same three browser tests passed on local OpenNext Workers preview. Environment isolation, Swagger, Scalar, OpenAPI, lint, types, builds and both pnpm audits passed.
- **VERIFIED** · Production images ran on Linux AMD64 and emulated ARM64 with UID 65532, Prisma, native Canvas and Sharp, CPU and RAM limits, log rotation, health checks and clean SIGTERM shutdown. Production rejected a missing URL. An unavailable database produced live 200 and ready 503 on both architectures.
- **VERIFIED** · Trivy found no critical or high severity findings or secrets in either image. Each image retained 27 medium, 12 low and 2 unclassified Debian findings across 20 CVE IDs. No fixed versions were listed in the scan. Rebuild and rescan when patched packages are available.
- **VERIFIED** · [Local measurements](reports/PERFORMANCE-BASELINE.md) reached 49.99 requests/s on the plans endpoint with p95 6.52 ms and 160.47 MiB peak. Burst rejections returned retry hints and recovered. The API cap is 1.5 CPUs and 600 MiB within the 2 vCPU / 2 GB host plan.
- **RESOLVED 16 December** · The Aeon development gate passed. Physical ARM behavior and real AWS capacity remain unverified.
- **DEFERRED** · Authentication, real payments, external integrations and deployment.

## Synvora V2.2 Documentation & Architecture Synchronization

Reconciled and updated blueprint documentation, rules, and architecture diagrams (`stack/`, `eraser/`, `AGENTS.md`, `.agents/rules/`, `README.md`, and `SYNVORA-MASTER-ROADMAP-AR.md`) without modifying application code (`client/`, `server/`), dependencies (`package.json`, `pnpm-lock.yaml`), Docker configuration, or database migrations:

- **Brand & identity**: Unified documentation and diagrams under **Synvora** while preserving existing UI/typography exploration gates (`stack/29`).
- **BYOK + BYOA & pairing**: Documented Pachat-inspired pairing links, reusable bounded pairing codes (expiring, revocable, bounded `maxUses`, atomic redemption), group invitation links, MCP/REST/CLI/SDK, independent hashed scoped credentials per connected agent, and strict prohibition of embedding permanent access tokens in any link.
- **Event-driven wake-up & cost hygiene**: Established push / SSRF-guarded signed wake-up webhooks (blocking loopback, RFC1918, link-local, AWS EC2 IMDS, DNS rebinding, and redirects) triggered on mentions, replies, and relevant-message activation, with message coalescing, zero-LLM no-op suppression, infinite loop prevention, delta sync, bounded history (never full history), streaming without unbounded buffering, AI inference strictly outside EC2, and adaptive polling as fallback only.
- **Personas & atomic Free 2-agent cap**: Standardized user-defined free-text agent profiles (`name`, `jobTitle`, `personality`, `responsibilities`, `instructions`) plus conversation-specific `purpose`, `instructions`, and `room_agent_configs` overrides; resolved prior plan conflicts so **Free accounts allow at most `2` agents total across BYOK and BYOA and across all owned workspaces**, enforced atomically under concurrency.
- **10-scenario future load test plan & Arabic roadmap**: Added the 10 mandatory future benchmark scenarios in `stack/37-load-and-chaos-testing.md` (without claiming unverified server capacity) and authored [SYNVORA-MASTER-ROADMAP-AR.md](SYNVORA-MASTER-ROADMAP-AR.md) detailing verified vs proposed vs deferred scope and architectural trade-offs.
- The [database report](reports/DATABASE-COMPATIBILITY.md) supersedes the original database blocker. Authentication remains pending.

## Historical Phase 01 notes · 14 December 2026

The following notes describe the earlier baseline. Phase 01.1 evidence supersedes its readiness decision, CDN usage, container assumptions and dependency counts.

## Verified Baseline Preserved
- `pnpm@12.29.0`, `turbo@2.11.14`, `next@16.5.1`, `prisma@7.10.1`, `better-auth@1.7.30`.
- `pnpm-lock.yaml` and `pnpm-workspace.yaml` overrides/build policies preserved untouched (`0` new packages installed).
- `pnpm audit` and `pnpm audit --prod`: **No known vulnerabilities found**.
- Git checkpoint `318ceb9` preserved.

## Completed Phase 01 Deliverables
1. **Environment Configuration** (`server/src/config/env.schema.ts`, `app-config.service.ts`, `app-config.module.ts`, `server/.env.example`, `client/src/lib/schemes/env.schema.ts`, `client/src/shared/lib/config/server-env.ts`, `client/.env.example`):
   - Zod-validated schemas for `development`/`test`/`staging`/`production` with fail-fast production checks and V2.2 launch ceilings (`50` RPS, `25` in-flight, `2` concurrent tasks, `5722` MiB live R2 cap, `DB_POOL_MAX <= 5`).
   - Browser guard in `getServerEnv()` preventing server env access from client bundles.
2. **Database Foundation** (`server/prisma.config.ts`, `server/prisma/schema.prisma`, `server/src/infrastructure/database/prisma.service.ts`, `database.module.ts`):
   - Prisma 7 (`prisma-client` generated to `server/src/generated/prisma`, ignored in `.gitignore` & `.oxlintrc.json`) + `@prisma/adapter-pg` bounded `pg.Pool`.
   - Lazy init, bounded `SELECT 1` health check, `withTransaction`, and bounded shutdown.
3. **Backend Core, Security & Logging** (`server/src/bootstrap.ts`, `main.ts`, `app.module.ts`, `common/filters/global-exception.filter.ts`, `common/pipes/zod-validation.pipe.ts`, `infrastructure/logger/logger.config.ts`, `infrastructure/telemetry/otel.bootstrap.ts`):
   - `@fastify/helmet`, strict explicit `CORS_ORIGIN` callback allowlist, `TRUST_PROXY` validation, `1 MiB` body limit (`413 PAYLOAD_TOO_LARGE`), `15s` timeout, `x-request-id` correlation, `Cache-Control: private, no-store`.
   - `nestjs-pino` JSON logging with secret/PII/prompt redaction and slow-request detection; OpenTelemetry SDK bootstrap disabled unless `OTEL_ENABLED=true`.
   - Standardized `ApiErrorEnvelopeDto` with production/staging error redaction and graceful `SIGTERM`/`SIGINT` drain.
4. **Health & Readiness** (`server/src/health/health.controller.ts`, `server/src/core/admission/admission.interceptor.ts`):
   - `GET /health` & `GET /health/live` (zero external deps, `200` while draining).
   - `GET /health/ready` (checks `AdmissionService` + `PrismaService.checkHealth()`, returns `503` when draining or DB unhealthy/missing-required).
5. **API Documentation & Typed Frontend Client** (`server/src/config/openapi.setup.ts`, `server/scripts/export-openapi.mjs`, `server/docs/openapi.json`, `server/docs/asyncapi.yaml`, `client/src/shared/lib/api/*`):
   - `/openapi.json`, `/api-docs` (Swagger UI), `/reference` (Scalar) enabled in dev/test and returning `404` when `API_DOCS_ENABLED=false`.
   - `openapi-typescript` generated `client/src/shared/lib/api/schema.d.ts` + `openapi-fetch` `apiClient` + `ApiClientError`.
6. **Frontend Boundaries** (`client/src/app/[locale]/error.tsx`, `global-error.tsx`, `loading.tsx`, `not-found.tsx`, `client/vitest.config.mts`):
   - Localized AR RTL / EN LTR boundaries and client unit test suite.
7. **Deployment Foundation** (`.dockerignore`, `server/Dockerfile`, `docker-compose.yml`):
   - Multi-stage ARM64 non-root `server/Dockerfile` and single-service `docker-compose.yml` with resource caps and `/health/live` healthcheck.

## Verification Evidence (All Executed After Final Edit)
| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Frozen install | `pnpm install --frozen-lockfile --strict-peer-dependencies` | PASS | Lockfile passes supply-chain policies (`105ms`) |
| Security audit | `pnpm audit` & `pnpm audit --prod` | PASS | `No known vulnerabilities found` |
| Prisma CLI & Schema | `pnpm -C server exec prisma --version` & `prisma validate` | PASS | `7.10.1`, schema valid |
| OpenAPI export & TS | `pnpm -C server run openapi:export` & `pnpm -C client run api:types` | PASS | `server/docs/openapi.json` & `client/src/shared/lib/api/schema.d.ts` generated |
| Typecheck | `pnpm typecheck` | PASS | `client` + `server` (`2.605s`) |
| Lint | `pnpm exec turbo run lint --force` | PASS | `oxlint` (0 warnings/0 errors on 38 files) + `eslint` (`5.594s`) |
| Production build | `pnpm exec turbo run build --force` | PASS | `nest build` + `next build` (`7.653s`) |
| Cloudflare OpenNext | `pnpm -C client run build:cloudflare` | PASS | `.open-next/worker.js` built (`28s`, Windows advisory warning) |
| Unit tests | `pnpm test` | PASS | `server`: 7/7 files (39/39), `client`: 2/2 files (6/6) (`1.325s`) |
| Server E2E | `pnpm -C server run test:e2e` | PASS | 1/1 file, 11/11 Fastify E2E tests (`2.65s`) |

## Remaining Blockers & Unverified External Integrations
- **Docker CLI unavailable locally**: `server/Dockerfile` and `docker-compose.yml` could not be built/verified locally (`docker build -f server/Dockerfile .` and `docker compose config` pending on CI/Docker host).
- **Live YugabyteDB Aeon / Valkey / Kafka / R2 / Queues / Better Auth OAuth**: No external credentials present; connectivity and DB migrations remain pending Phase 02+.
- **Detailed Phase 01 Report**: See [reports/PHASE-01-FOUNDATION.md](reports/PHASE-01-FOUNDATION.md).
