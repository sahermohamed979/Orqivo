# Coding-agent rules (Synvora V2.2)

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


These portable Markdown files supplement root AGENTS.md. For Codex: copy/merge `stack/AGENTS.md` into repository root and reference the applicable rules in every task. For Antigravity: use the installed client's workspace rules mechanism (verify current supported format/path) or explicitly ask it to read these files; a folder named rules alone does not guarantee auto-loading. Do not maintain conflicting duplicate rules. Do not override platform safety or user permissions. Rules apply to all versions unless marked future.

Rule 08 (`08-agent-profiles-rag-memory.md`) applies to profiles, knowledge, retrieval and memory; keep workspace rule copies in sync.

Rules 09–13 cover memory, evidence/grounding, private delegated control plane, group chat and desktop. Apply them alongside earlier rules. Chapter 21–25 requirements are normative for revision 1.2; basic memory V0.5/V1.0, advanced V1.3, desktop V1.5. Reconcile root AGENTS.md and workspace copies before planning.

Rules 14–15 apply to agent-first navigation/themes and public SaaS/entitlements/billing. Chapters 26–27 supersede conflicting earlier navigation/billing timing. Synchronize root AGENTS.md and workspace rule copies.

## Additional rule
[16-user-experience-design.md](16-user-experience-design.md) applies to all user-facing UI work and complements rules 02, 12, 13 and 14.

[17-impeccable-design.md](17-impeccable-design.md) is mandatory for UI/UX work and complements rule 16. Follow chapter 29; verify actual installed skill capabilities.

## Revision 1.6
[18-free-first-data-and-resilience.md](18-free-first-data-and-resilience.md) is mandatory for all data, storage, queue, infrastructure and cost changes; it supersedes older conflicting defaults.

## V2.2 active rules
- [20-performance.md](20-performance.md)
- [21-reliability.md](21-reliability.md)
- [22-subscriptions-and-quotas.md](22-subscriptions-and-quotas.md)
- [23-resource-protection.md](23-resource-protection.md)
- [24-caching-and-events.md](24-caching-and-events.md)
- [25-production-readiness.md](25-production-readiness.md)

- [26-auth-and-tokens.md](26-auth-and-tokens.md)
- [27-edge-and-realtime-security.md](27-edge-and-realtime-security.md)

- [28-balanced-portfolio-launch.md](28-balanced-portfolio-launch.md) — mandatory V2.2 public/demo isolation and launch limits.

- [29-platform-staff-and-quotas.md](29-platform-staff-and-quotas.md) — binding delegated administration and hierarchical quota rules.
