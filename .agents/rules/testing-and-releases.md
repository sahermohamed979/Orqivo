---
trigger: model_decision
description: "Apply when writing tests, designing Chapter 37 load/chaos benchmarks, running verification checks, or evaluating V0.1-V1.0 release gates"
---

# Testing & Release Gates

Canonical sources: `stack/09-testing-and-acceptance.md`, `stack/10-implementation-plan.md`, `stack/37-load-and-chaos-testing.md`, `stack/rules/07-testing.md`, `25-production-readiness.md`.

- **Acceptance first**: Define exit criteria before implementing. Combine unit tests with real DB/Valkey integration, OpenAPI contract tests, and Playwright E2E as appropriate.
- **Mandatory negative & Synvora failure cases**: Test auth denial, cross-tenant isolation, duplicate/replay idempotency, reusable bounded pairing code exhaustion/expiry/revocation, group invite revocation, SSRF webhook blocks (including EC2 IMDS), reconnect delta sync, event-driven wake-up coalescing & zero-LLM no-op suppression, loop prevention, **concurrent cross-workspace Free 2-agent cap races**, cache isolation (logout/switch), RTL/mobile, Light/Dark/System themes, and optional Valkey/Kafka/AI provider outage handling.
- **Future load & chaos suite (`37`)**: Benchmark concurrent users, event-driven connected agents, HTTP/WS bursts, reconnect storms, chat bursts, DB pool saturation, queue backlog/recovery, AI provider outages, tenant fairness, and CPU/RAM/latency/error telemetry before revising launch ceilings.
- Require at least 100 active authenticated concurrent users for a realistic 30-minute run and an independent 100-request simultaneous spike. Ordinary API p95 < 500 ms, unexpected errors < 1%, zero data loss and zero tenant isolation violations. Verify denial of guest access and the atomic Free cap of two BYOA/BYOK agents per tenant across workspaces. Growth target 250 users. Preserve all current ceilings.
- **Build & runtime checks**: Run `pnpm lint`, `pnpm typecheck`, `pnpm build`, and targeted tests. Verify Cloudflare OpenNext preview for frontend changes and ARM64 container smoke tests for backend deployment changes when applicable.
- **Evidence integrity**: Never weaken tests to pass, invent capacity metrics, claim unverified throughput, or treat mocked providers as real compatibility proof. Report exact commands, outputs, failures, and skipped tests.
