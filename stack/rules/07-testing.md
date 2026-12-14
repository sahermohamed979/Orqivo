# Testing and release rules

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.

- Define acceptance before coding. Unit + real DB/Redis integration + contract + Playwright E2E as relevant. Test auth, tenant boundaries, retries, duplicates, revoke, reconnect and failure modes.
- Run lint/typecheck/build; Cloudflare adapter preview, ARM64 deployment smoke and migration rehearsal where applicable. k6 with documented workload and actual reports; no invented capacity.
- Never weaken tests to green or use mocked providers as real compatibility proof. Report exact commands, results, failures and skipped tests.
- Follow V0.1–V3.0 release gates. No unapproved production mutation or rollout. Security, restore and cache isolation gates before V1.0.

- Test agent-first rail, theme persistence/OS changes, mobile/RTL and public signup/quotas; payment sandbox tests only in approved monetization scope.
