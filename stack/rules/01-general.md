# General engineering rules

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.

- Read root AGENTS.md and current version gates. Inspect existing code before creating files. Keep diffs narrow; preserve user work.
- Strict TypeScript, typed boundaries, meaningful names, feature/domain modules. Use pnpm frozen lockfile, pinned compatible dependencies and maintained libraries. Avoid unnecessary dependencies or premature microservices.
- No hardcoded secrets, fake data in production, silent catches or hidden side effects. Use structured redacted errors/logs.
- No unapproved production actions, spend, destructive git commands or migrations. Report evidence, limitations and changed files.
