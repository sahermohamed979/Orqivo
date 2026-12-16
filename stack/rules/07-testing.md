# Testing and release rules

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.

- Define acceptance before coding. Unit + real DB/Valkey-compatible container integration + contract + Playwright E2E + k6/Socket.IO load & chaos tests (HTTP+WS, concurrent users + connected agents, external agent reconnect storms, message bursts + coalescing, DB pool saturation, queue backlog/recovery, AI provider outages, tenant fairness, CPU/RAM/latency/error rates) as relevant. Test auth, tenant boundaries, concurrent Free 2-agent cross-workspace registration races, reusable bounded pairing code races/expiry/revocation, group invite links, wake-up webhook SSRF/replay, retries, duplicates, revoke, reconnect and failure modes.
- [Chapter 37](../37-load-and-chaos-testing.md) requires at least 100 authenticated active concurrent users for 30 realistic minutes and a separate spike of 100 simultaneous requests. Require ordinary API p95 < 500 ms, unexpected errors < 1%, zero data loss and zero tenant isolation violations. Record event-driven agent work separately. Growth target 250 users. No automatic limit increase.
- Run lint/typecheck/build; Cloudflare adapter preview, ARM64 deployment smoke and migration rehearsal where applicable. k6 with documented workload and actual reports; no invented capacity.
- Never weaken tests to green or use mocked providers as real compatibility proof. Report exact commands, results, failures and skipped tests.
- Follow V0.1–V3.0 release gates. No unapproved production mutation or rollout. Security, restore and cache isolation gates before V1.0.

- Test agent-first rail, theme persistence/OS changes, mobile/RTL and public signup/quotas; payment sandbox tests only in approved monetization scope.
