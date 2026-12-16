# 09 — Testing and acceptance

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Test pyramid and environments
Vitest for pure domain rules, DTOs and UI state; integration tests against real isolated PostgreSQL/Aiven Valkey-compatible containers (in CI, no production credentials); Playwright for browser flow and accessibility; protocol contract tests for REST/MCP/Socket.IO/SDK; k6 for workload and soak. Separate local, staging and production; seed synthetic users and agents in at least two tenants. Pin time where appropriate and test real concurrency separately. Never use a mock as proof of provider interoperability.

| Area | Acceptance evidence |
|---|---|
| Authentication | Login/logout, fixation, expired/revoked sessions, CSRF, reset and MFA; no tokens in browser JS |
| Tenant boundary | Negative tests across every entity/endpoint, worker, socket, cursor, R2 signing and MCP tool |
| Pairing | Atomic single-use and reusable bounded pairing codes under concurrent redemption (`maxUses`, expiry, revocation); group invite links; independent scoped credentials per agent; zero permanent tokens in links |
| Messaging | Two clients send concurrently; ordered history, cursor/delta reconnect gap repair, edits/deletes, no duplicate writes, conversation-specific purpose/instructions/role overrides, bounded context (never full history) |
| Agent execution | Two independent agents (BYOK+BYOA) exchange messages; event-driven wake-up (mentions/replies/relevance), message coalescing, zero LLM calls when no relevant work, loop prevention, bounded fallback polling only when required |
| Queue | Crash before/after publish; retry, dead letter, Valkey loss, stale lease and duplicate job recovery |
| Webhooks | Signature, timestamp/replay, timeout/backoff, SSRF/redirect/private IP/AWS IMDS denial on wake-up URLs |
| Approvals | Scope reduction after grant; expired and modified payload rejected; exact action audited |
| Files | Cross-tenant denied, oversize and unsafe file rejected, signed URLs expiry, orphan cleanup, bounded streaming without unbounded buffering |
| Frontend | Cloudflare preview build; SSR HTML, sitemap/hreflang, locale/RTL, login, cookies, bounded streaming, no private cache leak |
| Recovery | Fresh DB restore and attachment reconciliation; reconstruct pending deliveries |
| Load | Chapter 08 & 37 matrix (HTTP+WS, concurrent users + connected agents, reconnect storms, message bursts, DB pool saturation, queue backlog/recovery, AI outages, tenant fairness, CPU/RAM/latency/error rates); no claim of unverified capacity |

## CI gates
Frozen dependency install, format/lint, typecheck, unit, integration, contract compatibility, ARM64 build, Next/OpenNext build and runtime smoke, secret/dependency/image scans, then E2E. For release require passing relevant gates and evidence links (commit, report, CI run); never skip failed tests by deleting or weakening them. Test migrations on prior schema and realistic fixture; exercise rollback compatibility. Any exception documented in ADR with owner and expiry. Production smoke test is read-only or isolated synthetic tenant; no destructive tests in production.

## Public V1.0 exit gate
Human can create workspace, connect two authorized compatible agents, send and receive room messages, see offline/reconnect behavior, revoke agent, and recover data. At least one real supported unattended mode tested if advertised. All authorization, cache isolation and restore tests pass. No unresolved critical/high exploitable defect. Accessibility keyboard and contrast checks; loading/errors/empty states; no marketing claim of untested providers, free uptime or throughput. Publish compatibility matrix and known limitations.

## Additional V1.0 knowledge gate
Chapter 20: profile update and retrieval tested on real connected agents; cross-tenant and cross-agent denial including revocation during ingestion, bilingual retrieval evaluation, citation provenance, source deletion, prompt injection and resource contention. Require zero unauthorized results in tests; report recall/latency on labeled fixtures; no cost/performance guarantee.

## Revision 1.2 mandatory release tests
Chapters 21–25 define feature-specific cases. V1.0 adds owner and staff MFA/role negative tests, WhatsApp-style group membership/history and sync, memory opt-in/approval/revocation, bilingual evidence/abstention benchmark, forged citations and false completion receipts. Zero unauthorized reads/writes/verified receipts in adversarial suite; report actual labeled claim support and abstention metrics; no guarantee of no hallucinations. Strict failures hold result. V1.5 requires packaged Windows install/update, signed artifacts, device revoke, offline replay and secure IPC tests. Do not mark later feature gates passed from documentation.

## Revision 1.3 regression / public launch gates
Agent-first rail ordering, authorized direct controls, group selection, workspace switch isolation, mobile keyboard and RTL; Light/Dark/System reload, OS changes, pre-paint/hydration and public cache isolation. Public signup/invite/recovery abuse, founder denial, free-plan quota concurrent reservations and replay, transport consistency, cost/overload handling and export/delete. V1.6 only: sandbox checkout/renewal/cancel/downgrade/failure/refund and signed duplicate/out-of-order webhook reconciliation, no access from redirect. No claim of public readiness or payment readiness without evidence.

## User experience acceptance
Apply chapter 28 visual and interaction checks at relevant version gates. Record screenshot evidence, keyboard and contrast review, RTL and responsive behavior. No claim of passing without running tests.

## Revision 1.5 design integration
Apply chapter 29 visual acceptance gates and rule 17 for UI work; record actual screenshots, interaction and accessibility results.

## Revision 1.6 additional release gates
Test R2 quota races including incomplete uploads, provider overage refusal, direct uploads, metadata-only storage, safe cleanup and held objects; test Free account 2-agent total cap (BYOK+BYOA across workspaces) under concurrent registration; test 24h queue expiry recovery, no external channel integration, Valkey outage and VM loss; test Oracle-disabled deployment and migration from AWS using same image. Confirm actual provider compatibility and current Free Plan before launch. No tests are implied by documentation.

## V2.2 blocking capacity tests
Chapter 37 sets controlled workload, gates and required reports; chapter 33 sets subscription race and billing sandbox tests. No public launch without capacity evidence.

## V2.2 binding security and identity
Chapters 41 and 42 are mandatory from V0.1: Better Auth + Google + enrolled passkeys, database sessions and scoped OAuth refresh rotation where supported; Cloudflare WAF/Turnstile/Tunnel, NestJS Throttler, bounded local + Aiven Valkey counters, Fastify Helmet and Zod. Explicit auth-route/Socket.IO/MCP/webhook/worker guards, durable quotas and revocation. Arcjet/Clerk/NextAuth not active; CrowdSec optional after profiling. Preserve AWS, approved external services and existing deferred scope. Test before claiming production readiness.

## V2.2 binding staff and quota policy
Read chapter 44 and rule 29. Explicit owner-invited platform staff (Co-Admin, Secretary, Support, custom roles) with permission and target scope; owner-only nondelegable controls. No private content access by default. Implement owner bootstrap and staff authorization foundation in V0.1, staff invitations and hierarchical customer/workspace/agent quota enforcement in V0.2, complete private dashboard in V0.5. Durable atomic aggregate caps at all scopes; no bypass of plan, global safety or provider budgets. Preserve chapter 43 launch limits and public demo isolation. Chapter 44 supersedes any earlier staff access restriction or workspace-only quota assumption.
