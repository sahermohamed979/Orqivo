---
trigger: model_decision
description: "Apply when writing tests, running verification checks, or evaluating V0.1-V1.0 release gates"
---

# Testing & Release Gates

Canonical sources: `stack/09-testing-and-acceptance.md`, `stack/10-implementation-plan.md`, `stack/rules/07-testing.md`.

- **Acceptance first**: Define exit criteria before implementing. Combine unit tests with real DB/Redis integration, contract tests, and Playwright E2E as appropriate.
- **Mandatory negative & failure cases**: Test auth denial, cross-tenant isolation, duplicate/replay idempotency, credential revocation, reconnect sync, quota races, cache isolation (logout/switch), RTL/mobile, Light/Dark/System themes, and optional Kafka outage handling.
- **Build & runtime checks**: Run `pnpm lint`, `pnpm typecheck`, `pnpm build`, and targeted tests. Verify Cloudflare OpenNext preview for frontend changes and ARM64 container smoke tests for backend deployment changes when applicable.
- **Evidence integrity**: Never weaken tests to pass, invent capacity metrics, or treat mocked providers as real compatibility proof. Report exact commands, outputs, failures, and skipped tests.
