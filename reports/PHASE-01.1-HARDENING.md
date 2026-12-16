# Synvora · Phase 01.1 hardening and verification

15 December 2026 · V2.2 · Local Windows workspace · Starting revision `c612a2e`

**CONDITIONAL GO for the next database compatibility gate only.** Local application and container checks passed. Persistent authentication, session storage and live release remain gated on the [YugabyteDB checks](DATABASE-COMPATIBILITY.md). No Phase 02 feature, AWS provisioning, paid service or deployment was started.

The review used the actual client and server source, root and application instructions, the 44 architecture chapters, 29 numbered rules, seven workspace rule files, 18 diagram sources, progress, tracker and prior foundation report. The earlier readiness claim and ARM64 assumption were rechecked against this checkout and the current Phase 01.1 instructions.

## Findings and disposition

| Area | Classification | Result |
| --- | --- | --- |
| Next.js and Workers | VERIFIED | Next.js 16.5.1 fits OpenNext 1.21.0's Next peer range. Production build and local Workers preview served prerendered Arabic RTL and English LTR landing and demo routes. Both complete client journeys without API, model, authentication or socket traffic. Server Components remain the default. |
| Cache Components and Partial Prefetching | DEFERRED | Both stay off for the chosen adapter and cache, as detailed below. |
| Shared cache controls | VERIFIED | Only versioned framework assets get immutable headers. Browser tests cover CSS, HTML and eight reserved private/protocol paths with no-store, noindex and no redirects. Route placeholders cannot prove isolation of future authenticated tenant responses. |
| Private environment | VERIFIED | `server-only` protects the real module at compile time. Vitest alone uses the empty marker. A deliberate Client Component import failed for the intended reason. Synthetic private values were absent from the tested output. |
| Production dependency isolation | VERIFIED | Clean frozen Linux production install on each target. No API source, local environment, Nest CLI, Vitest, TypeScript or Prisma CLI at the application entry point. Generated Prisma and its PostgreSQL JS/WASM compiler import as non-root. |
| Container hardening and native libraries | VERIFIED | Linux AMD64 directly and Linux ARM64 under emulation. The final images ran Node 24.24.0, a canvas allocation, Sharp PNG encoding, Prisma creation and disconnect as UID 65532. |
| Docker and Compose runtime verification | VERIFIED | Both platforms passed health, signal, log canary and resource assertions. The API uses 1.5 CPUs, 600 MiB RAM without extra swap, 128 PIDs, 64 MiB tmpfs, read-only root, no new privileges, dropped capabilities, init, loopback publishing and three 5 MB log files. |
| Native ARM server and cloud capacity | BLOCKED | The local host is AMD64. ARM64 execution was emulated. No native ARM hardware, live provider or AWS benchmark was used. |
| Prisma and PostgreSQL | VERIFIED | Generation, explicit TLS options, pool limits, statement/query deadlines, transaction wrapper tests, single-flight bounded readiness and cleanup. See the [database evidence](DATABASE-COMPATIBILITY.md). |
| Live YugabyteDB and migration behavior | BLOCKED | Missing DATABASE_URL. No live connectivity, DDL, isolation, server-side cancellation or recovery claim. |
| Helmet, CSP and CORS | VERIFIED | API default-src remains none, framing denied and no inline allowance on the API. Exact allowed origins passed and unknown origins received no CORS authorization. Production requires explicit HTTPS origins. CORS controls browser access. Authentication remains a separate gate. |
| Proxy and request IDs | VERIFIED | Trust defaults to false. Reject blanket trust, numeric hop counts, zero-prefix ranges and malformed entries. Real Fastify adapter tests confirm the immediate untrusted peer wins over supplied IP headers and a configured trusted proxy uses the nearest untrusted hop. Duplicate, long and malformed IDs are replaced. Only 1–64 safe ASCII letters, digits, underscore and hyphen survive. |
| Error and logging isolation | VERIFIED | Error envelopes suppress raw parser, framework and internal diagnostics. Production readiness omits database and process metrics. Pino request serializers drop URL, headers and body. Tests pass canaries through credential, error, message, prompt and personal data fields. Future logging must also keep private data out of interpolated message text. |
| Deadlines, admission and graceful shutdown | VERIFIED | A pre-handler Fastify hook covers direct routes and body receipt. Permit cleanup handles completion, malformed bodies, thrown handlers, timeout and disconnect. The client combines its deadline with caller cancellation. The server passes aborts to participating I/O. Linux Compose stops delivered SIGTERM and exited zero without OOM or restart on both targets. |
| Swagger, Scalar, contracts and AsyncAPI | VERIFIED | Chrome rendered both UIs and the plans operation with no external requests, browser errors or CSP violations. The current five-route contract matches the served JSON, all 19 local references resolved and generated types passed the freshness check. AsyncAPI 3.0.0 YAML parsed with channels. No AsyncAPI CLI was installed. |
| HTTP, memory, probes and quotas | VERIFIED | [Local baseline](PERFORMANCE-BASELINE.md) includes the measured minute, burst recovery, semaphore, cancellations and concurrent quota results. No approved ceiling was raised. The quota engine is in memory and single-process. |
| Package policy | VERIFIED | Frozen install, strict peers, development and production audits passed. Workspace overrides and allowed build scripts are unchanged. The only direct addition is the pinned Scalar Fastify package. Neither forbidden CLI was added. |
| Live provider capacity, tenant identity, actual jobs and payments | DEFERRED | No infrastructure, authenticated user, worker execution, payment collection or paid subscription activation was involved. |

## Rendering and documentation decisions

A successful baseline Next build does not establish workerd semantics. OpenNext's installed `dist/cli/build/build.js` warns about incomplete Cache Components support. Its `dist/api/overrides/incremental-cache/static-assets-incremental-cache.js` explicitly throws on a composable entry and only serves build-time assets. The [upstream compatibility investigation](https://github.com/opennextjs/opennextjs-cloudflare/pull/1318) tracks rendering and scheduling issues. [Next.js requires Cache Components for Partial Prefetching](https://nextjs.org/docs/app/api-reference/config/next-config-js/partialPrefetching). Revisit both flags together after compatible cache support and Worker tests for postponed shells, request isolation and invalidation. Standard public prerendering remains enabled. See [OpenNext caching](https://opennext.js.org/cloudflare/caching) and [Next.js environment boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components#preventing-environment-poisoning).

The API uses the local Swagger distribution already bundled with Nest Swagger. Scalar uses `@scalar/fastify-api-reference@1.88.0` to supply its local script. Swagger's remote validator is disabled. Documentation CSP allows same-origin scripts and hashes the trusted static initializer. Inline styles are scoped to the documentation pages. The global Helmet policy remains strict. Scalar redirects `/reference` to `/reference/`. Documentation defaults off in staging and production. If enabled elsewhere, restrict ingress to authorized operators. See [Swagger UI configuration](https://swagger.io/docs/open-source-tools/swagger-ui/usage/configuration/) and [Fastify proxy trust](https://fastify.dev/docs/latest/Reference/Server/#trustproxy).

## Required command evidence

Every row below finished with exit code 0. Output excerpts omit terminal color, working paths and routine build progress.

| Command | Status | Observed output |
| --- | --- | --- |
| `pnpm install --frozen-lockfile --strict-peer-dependencies` | VERIFIED | Lockfile passes supply-chain policies · Done in 1.1s using pnpm v12.29.0 |
| `pnpm audit` | VERIFIED | No known vulnerabilities found |
| `pnpm audit --prod` | VERIFIED | No known vulnerabilities found |
| `pnpm typecheck` | VERIFIED | Tasks: 2 successful, 2 total · 28.353s |
| `pnpm exec turbo run lint --force` | VERIFIED | Found 0 warnings and 0 errors. · Tasks: 2 successful, 2 total · 22.99s |
| `pnpm exec turbo run build --force` | VERIFIED | Tasks: 2 successful, 2 total · 14.852s |
| `pnpm test` | VERIFIED | client 7 passed (7) · server 52 passed (52) |
| `pnpm -C server run test:e2e` | VERIFIED | Test Files 2 passed (2) · Tests 18 passed (18) |
| `pnpm -C client run test:e2e` | VERIFIED | 3 passed (7.7s) |
| `pnpm -C client run build:cloudflare` | VERIFIED | OpenNext build complete. |

The 80 unique unit and E2E tests include 59 unit, 18 API and three portfolio tests. The same three portfolio tests also passed under local Wrangler in 16.1 s. OpenNext still warns about Windows and experimental Node middleware. Run the same checks on Linux before release. The install listed existing pending approvals for `@tanstack/react-table` and `skills`. No approval or override was changed. The added Scalar package uses the installed Fastify plugin bridge because the dependency tree contains Fastify 5.12.8 and 5.12.9. The options remain type-checked. Recheck after dependency changes.

## Additional local evidence

```text
pnpm -C client run test:env
PASS: Next rejected a Client Component importing the real server environment.
PASS: no secret canary in 36 browser files or 27 public HTML/RSC files.

pnpm -C server run openapi:export
$ pnpm run build && node scripts/export-openapi.mjs
pnpm -C client run api:types
openapi-typescript 7.13.0
pnpm -C client exec openapi-typescript ../server/docs/openapi.json -o src/shared/lib/api/schema.d.ts --check
openapi-typescript 7.13.0

pnpm -C client exec node scripts/check-api-docs.mjs
PASS: served and exported OpenAPI agree on all five routes
PASS: /api-docs rendered Synvora API and plans, no browser errors, CSP violations or external requests
PASS: /reference rendered Synvora API and plans, no browser errors, CSP violations or external requests

Ad hoc local checks
YAML parse OK: Compose policy checks and AsyncAPI 3.0.0
OpenAPI references resolved: 19
Body limit: 1048576 200 1048577 413
PASS: over-limit env rejected and non-docs CSP strict
Process /health/live status 200
Local SIGTERM event shutdown exit 0
```

The deliberately failing import fixture is stored under ignored Playwright output. The environment scan covers this build and these synthetic values. The static demo and private-path tests do not inspect a live CDN account. The shutdown test used the real entry point and an in-process signal event on Windows.

## Linux image verification

The first clean Docker build failed at `pnpm --prod deploy --offline` with `ERR_PNPM_NO_OFFLINE_META` for `@hono/node-server`. The earlier Windows check used a warm local store. The Dockerfile now installs production packages against the original frozen workspace lock, selecting the target Linux CPU and glibc. Prisma generation and TypeScript compilation run on the builder. Only the runtime tree, package manifest and compiled output enter the pinned distroless Node 24 image. The image uses a shell-free health command, an explicit Node entry point, non-root UID/GID 65532 and root-owned application files.

The test fixture uses a unique Compose project, a random loopback port and no retries via automatic restart. It retains the service health command, deadlines and resource settings. The script cleans up only that project's containers and network. Use a fresh verification tag for a separate run. See [Docker multi-platform builds](https://docs.docker.com/build/building/multi-platform/).

```powershell
docker compose config --quiet
foreach ($arch in @('amd64','arm64')) {
  $image = "synvora-verify:p011-$arch-v2"
  docker buildx build --progress=plain --platform "linux/$arch" --load -f server/Dockerfile -t $image .
  if ($LASTEXITCODE) { throw "Build failed for $arch" }
  node server/scripts/check-container.mjs $arch $image smoke
  if ($LASTEXITCODE) { throw "Smoke failed for $arch" }
}
node server/scripts/check-container.mjs amd64 synvora-verify:p011-amd64-v2 outage
node server/scripts/check-container.mjs arm64 synvora-verify:p011-arm64-v2 outage
node server/scripts/check-container.mjs amd64 synvora-verify:p011-amd64-v2 load
```

The verification host ran Docker Engine 29.10.2, Compose 5.8.1 and Buildx 0.39.0 on Docker Desktop Linux/AMD64. The VM exposed 12 CPUs and 8,288,751,616 bytes of memory. The [resource limits](https://docs.docker.com/engine/containers/resource_constraints/) apply to the API container. Neither the host nor emulated ARM timings establish AWS capacity.

| Linux target | Platform manifest SHA-256 | Production dependencies before → after cleanup (KiB) | Docker size after unpack (bytes) |
| --- | --- | ---: | ---: |
| AMD64 | `79097d5d8c1e23454ba1e4d33272469745a2c4388f3cbbf28674d88fbafd8e64` | 765,636 → 530,064 | 896,689,344 |
| ARM64, emulated | `6044586ed5696f2d003c97f7a7d19b9dd5b4eebd763b4375bd257fbe6adafcc6` | 749,672 → 514,100 | 883,794,645 |

The size columns measure different things. BuildKit `du -sk` on the production tree showed 235,572 KiB (230.1 MiB) saved per target by omitting source maps and declaration files. The final Engine 29 `image inspect --platform` sizes after the first run reflect local storage, including packed and unpacked data on this host. The previous Dockerfile failed before export so there is no measured whole-image reduction against that baseline. The lock resolves a Next.js peer via Better Auth and therefore includes Sharp and SWC in the server runtime graph. Keep that size cost visible when reviewing future dependency updates.

Both builds reported 466 packages, Prisma 7.10.1, and `x64 65532 Prisma OK` or `arm64 65532 Prisma OK`. The harness verifies the image index ID and platform manifest separately. In the first run, comparing the two distinct IDs directly caused a false failure. The first cold ARM run also exceeded the external test client's 100-second process timer while unpacking and waiting for health. The test client allows 210 seconds for ARM Compose startup. Service health timing, CPU, RAM and SIGTERM limits are unchanged. Subsequent ARM smoke and outage tests passed.

| Local runtime check | AMD64 | Emulated ARM64 |
| --- | --- | --- |
| Node 24.24.0, UID 65532, CA store, generated Prisma, native canvas, Sharp PNG | Pass | Pass |
| cgroup v2 CPU quota / period, memory, Node constrained memory | 150000 / 100000, 629145600 bytes for both memory readings | Same |
| Test mode, optional DB, Docker healthy, live / ready | 200 / 200 | 200 / 200 |
| Production, missing URL | Exit 1 | Exit 1 |
| Production, unreachable loopback fixture, live / ready | 200 / 503 | 200 / 503 |
| Disabled docs, untrusted origin, request IDs, no-store, redaction canary | Pass | Pass |
| Compose stop with SIGTERM | Exit 0, no OOM, zero restarts | Exit 0, no OOM, zero restarts |

The unavailable database used synthetic credentials and a closed loopback port. Readiness returned a sanitized unhealthy response. Neither the success nor outage test ran database SQL against a managed service. See [local load and concurrency evidence](PERFORMANCE-BASELINE.md).

### Selected runtime output

```text
$ node server/scripts/check-container.mjs arm64 synvora-verify:p011-arm64-v2 outage
image synvora-verify:p011-arm64-v2 sha256:6044586ed5696f2d003c97f7a7d19b9dd5b4eebd763b4375bd257fbe6adafcc6 883794645 bytes arm64
Production without database configuration rejected, exit 1
Compose healthy, read-only, caps dropped, resource limits and log rotation verified
{
  node: 'v24.24.0',
  arch: 'arm64',
  uid: 65532,
  limit: 629145600,
  prisma: 'ok',
  nativeCanvas: 'ok',
  sharpVersions: [ 'sharp@0.35.6_@types+node@24.19.5' ],
  cpu: '150000 100000',
  memory: '629145600'
}
live 200, ready 503
PASS: log canary absent, SIGTERM exit 0, no restart or OOM

$ node server/scripts/check-container.mjs amd64 synvora-verify:p011-amd64-v2 load
live 200, ready 200
{"target":25,"statuses":{"200":1500},"seconds":60,"rps":25,"p50":4.97,"p95":9.07,"p99":12.01,"cpuPercent":3.87,"peakMiB":156.89,"currentMiB":131.83}
{"target":50,"statuses":{"200":3000},"seconds":60.01,"rps":49.99,"p50":4.12,"p95":6.52,"p99":8.45,"cpuPercent":4.83,"peakMiB":160.47,"currentMiB":135.79}
burst, 4 x 20 { '200': 53, '429': 27 }
PASS: overload bounded with Retry-After and recovery
PASS: log canary absent, SIGTERM exit 0, no restart or OOM
```

The final forced rebuild completed both tasks in 29.039 seconds. The final uncached lint, typecheck and unit test run completed six of six tasks in 10.148 seconds. The API integration rerun passed 18 of 18. Both generated CycloneDX documents parsed with 630 components each. Scan metadata matched the final build configuration digests. The two v2 images and private JSON evidence were retained locally. The harness removed its test projects. Only intermediate v1 verification tags and temporary exported archives from this run were removed.

## Budget and failure checks

The API ceiling is 1.5 vCPUs and 600 MiB with `memory-swap` equal to the memory limit. The host retains 0.5 vCPU while this is the only service. The memory planning envelope is 450 MiB for the OS and system services, 600 for API, 350 reserved for a future worker and 100 for telemetry. That leaves about 407 MiB even when 2 GB means 2,000,000,000 bytes, or 548 MiB on a 2 GiB machine. Keep Docker, Tunnel, kernel overhead and transient allocations inside the host budget. Verify actual host headroom and rebalance CPU before adding a worker. Keep builds and scanning off the small deployment host.

- **VERIFIED** · The API compares RSS to the lower of 600 MiB and any smaller cgroup limit. Production also accounts for host memory pressure. Unit tests exercise both paths. A cgroup hard cap and process RSS measure different things.
- **VERIFIED** · A new regression test initially returned 200, 200, 429, 429 when external probes preceded the local one. The patched result is 200, 200, 429, 200. Docker liveness has an independent two-token budget selected by socket peer. Forwarded headers cannot select it. Error header and body IDs match when absent or malformed.
- **VERIFIED** · A clean production start without a database initially printed a second configuration stack after the generic error. Delaying the Nest application module import until validation removed the duplicate error. The built entry point exited 1 with the generic error only.
- **VERIFIED** · A network-disabled BuildKit step mounted the filtered source context read-only and checked all 40 regular files. Only manifests, the root lock and workspace policy, API build configuration, Prisma schema and application TypeScript entered the context. The API container test uses a synthetic authorization header, cookie, URL, prompt and request body as leak canaries.

## Image and dependency security

**VERIFIED** · Trivy 0.77.0 scanned both saved image archives, including the filesystem and image config for secrets, with networking disabled. The scanner image digest was `sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36`. The vulnerability DB was updated 2026-12-15 07:15 UTC and downloaded at 12:08 UTC. Both independent pnpm audits also returned zero known vulnerabilities.

| Target | Critical | High | Medium | Low | Unknown | Secret matches |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Linux AMD64 | 0 | 0 | 27 | 12 | 2 | 0 |
| Linux ARM64 | 0 | 0 | 27 | 12 | 2 | 0 |

These are finding rows per image, with 20 distinct CVE IDs each. The Debian base accounts for all rows, with no fixed package version reported by this scan. The two unknown-severity glibc entries are marked as minor issues for Debian trixie by the [CVE-2026-146837 tracker](https://security-tracker.debian.org/tracker/CVE-2026-146837) and the [CVE-2026-146838 tracker](https://security-tracker.debian.org/tracker/CVE-2026-146838). Keep the base digest pinned and refresh it when patched versions are available. Rebuild and rescan before any release. Results only cover the inspected versions, supported detectors and this database snapshot.

Private scan JSON and component-only CycloneDX inventories are under the ignored `tmp/synvora-011-evidence/` directory. Each scan identified 14 Debian package records, 483 Node package records and 131 Cargo records. Use the JSON scan results for severity and remediation, and the separate SBOMs for inventory. Trivy warned about an embedded third-party SBOM. Treat that part of the inventory as advisory. The application lock was checked independently with pnpm.

| Generated SBOM | SHA-256 |
| --- | --- |
| `amd64.cdx.json` | `A431DAFE09585E4051CCAF32D81A931F6ACD90D4B5A57F885CD7ADBF9DFBFD1D` |
| `arm64.cdx.json` | `15D0B80FEBBD118AA1283CF5E45956FED430DAD4ACD672F8D6E4ED1494F5BC6E` |

### Scan reproduction

Use the same [Trivy release](https://github.com/aquasecurity/trivy/releases/tag/v0.77.0) and record the vulnerability database timestamp. The scanner has no Docker socket. Only the public scanner and vulnerability database require downloads. Image analysis runs on local archives with the network disabled. Keep raw scanner output private because future failures may include secret matches.

```powershell
$scanner = 'aquasec/trivy:0.77.0'
$dir = (New-Item -Force -ItemType Directory tmp/synvora-011-evidence).FullName
$cache = (New-Item -Force -ItemType Directory "$dir/cache").FullName
docker run --rm --cpus 1 --memory 768m --cap-drop ALL --security-opt no-new-privileges --mount "type=bind,source=$cache,target=/cache" $scanner image --cache-dir /cache --download-db-only --no-progress --disable-telemetry
if ($LASTEXITCODE) { throw 'Database update failed' }
foreach ($arch in @('amd64','arm64')) {
  docker image save --platform "linux/$arch" --output "$dir/$arch.tar" "synvora-verify:p011-$arch-v2"
  if ($LASTEXITCODE) { throw 'Image export failed' }
  docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges --cpus 1.5 --memory 1400m --mount "type=bind,source=$dir,target=/evidence" $scanner image --cache-dir /evidence/cache --input "/evidence/$arch.tar" --skip-db-update --skip-java-db-update --offline-scan --no-progress --disable-telemetry --scanners vuln,secret --image-config-scanners secret --list-all-pkgs --format json --output "/evidence/$arch.json" --timeout 10m
  if ($LASTEXITCODE) { throw 'Image scan failed' }
  $report = Get-Content -Raw "$dir/$arch.json" | ConvertFrom-Json
  $report.Results.Vulnerabilities | Where-Object { $_ } | Group-Object Severity | Select-Object Count,Name
  docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges --cpus 1 --memory 700m --mount "type=bind,source=$dir,target=/evidence" $scanner convert --format cyclonedx --output "/evidence/$arch.cdx.json" "/evidence/$arch.json"
  if ($LASTEXITCODE) { throw 'SBOM generation failed' }
  if (($report.Results.Vulnerabilities | Where-Object { $_.Severity -in @('HIGH','CRITICAL') }) -or ($report.Results.Secrets | Where-Object { $_ })) { throw 'Check findings before release' }
}
```

## Modified files

The list covers Git-visible changes. The local ignored `client/.env.example` also uses Synvora as the default app name. The tracked client schema and both locales carry that default independently.

```text
.dockerignore
.gitignore
PROGRESS.md
README.md
client/e2e/portfolio.spec.ts
client/next.config.ts
client/package.json
client/scripts/check-api-docs.mjs
client/scripts/check-server-boundary.mjs
client/src/lib/schemes/env.schema.spec.ts
client/src/lib/schemes/env.schema.ts
client/src/messages/ar.json
client/src/messages/en.json
client/src/proxy.ts
client/src/shared/lib/api/client.spec.ts
client/src/shared/lib/api/client.ts
client/src/shared/lib/api/schema.d.ts
client/src/shared/lib/config/server-env.ts
client/vitest.config.mts
docker-compose.yml
pnpm-lock.yaml
reports/DATABASE-COMPATIBILITY.md
reports/IMPLEMENTATION-TRACKER.md
reports/PERFORMANCE-BASELINE.md
reports/PHASE-01.1-HARDENING.md
server/.env.example
server/Dockerfile
server/docs/asyncapi.yaml
server/docs/openapi.json
server/package.json
server/prisma.config.ts
server/scripts/check-container.mjs
server/scripts/check-load.mjs
server/scripts/export-openapi.mjs
server/scripts/local-api.mjs
server/src/app.controller.spec.ts
server/src/app.controller.ts
server/src/app.module.ts
server/src/app.service.ts
server/src/bootstrap.ts
server/src/common/filters/global-exception.filter.spec.ts
server/src/common/filters/global-exception.filter.ts
server/src/config/app-config.module.ts
server/src/config/env.schema.spec.ts
server/src/config/env.schema.ts
server/src/config/openapi.setup.ts
server/src/core/admission/admission.interceptor.ts
server/src/core/admission/admission.service.spec.ts
server/src/core/admission/admission.service.ts
server/src/health/health.controller.spec.ts
server/src/health/health.controller.ts
server/src/infrastructure/database/prisma.service.spec.ts
server/src/infrastructure/database/prisma.service.ts
server/src/infrastructure/logger/logger.config.spec.ts
server/src/infrastructure/logger/logger.config.ts
server/src/main.ts
server/src/modules/subscriptions/application/quota.service.spec.ts
server/src/modules/subscriptions/application/quota.service.ts
server/test/app.e2e-spec.ts
server/test/lifecycle.e2e-spec.ts
```
