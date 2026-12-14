# Coding-agent rules

> V1.8 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Close Version features are design references only, not implementation instructions.


These portable Markdown files supplement root AGENTS.md. For Codex: copy/merge `stack/AGENTS.md` into repository root and reference the applicable rules in every task. For Antigravity: use the installed client's workspace rules mechanism (verify current supported format/path) or explicitly ask it to read these files; a folder named rules alone does not guarantee auto-loading. Do not maintain conflicting duplicate rules. Do not override platform safety or user permissions. Rules apply to all versions unless marked future.

Rule 08 (`08-agent-profiles-rag-memory.md`) applies to profiles, knowledge, retrieval and memory; keep workspace rule copies in sync.

Rules 09–13 cover memory, evidence/grounding, private founder control plane, group chat and desktop. Apply them alongside earlier rules. Chapter 21–25 requirements are normative for revision 1.2; basic memory V0.5/V1.0, advanced V1.3, desktop V1.5. Reconcile root AGENTS.md and workspace copies before planning.

Rules 14–15 apply to agent-first navigation/themes and public SaaS/entitlements/billing. Chapters 26–27 supersede conflicting earlier navigation/billing timing. Synchronize root AGENTS.md and workspace rule copies.

## Additional rule
[16-user-experience-design.md](16-user-experience-design.md) applies to all user-facing UI work and complements rules 02, 12, 13 and 14.

[17-impeccable-design.md](17-impeccable-design.md) is mandatory for UI/UX work and complements rule 16. Follow chapter 29; verify actual installed skill capabilities.

## Revision 1.6
[18-free-first-data-and-resilience.md](18-free-first-data-and-resilience.md) is mandatory for all data, storage, queue, infrastructure and cost changes; it supersedes older conflicting defaults.
