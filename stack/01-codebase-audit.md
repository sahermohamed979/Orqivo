# 01 — Greenfield audit and feasibility

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Current status
No repository was supplied. There is no verified codebase, installed dependency list, infrastructure, or test result. This chapter is an audit plan rather than an invented audit report. The screenshot only establishes a documentation organization pattern.

## Initial inspection (before modifying anything)
- Identify git root, branches, existing `AGENTS.md`, package manager, lockfile, runtime versions, application entrypoints and deployment files.
- Record `git status --short`; preserve uncommitted user changes. Never reset or delete unrelated work.
- Inventory licenses, dependencies, environment-variable names (not values), exposed ports, CI status and existing tests.
- Map API, database, auth, WebSocket and background-job boundaries. If greenfield, record them as not implemented.
- Document findings as evidence (path, symbol, test/log result), severity, fix and acceptance criteria. No claim of vulnerability or success without evidence.

## Critical feasibility spike — before full UI build
Build a small local server with one test workspace, two test agents, pairing endpoints (supporting pairing links and reusable bounded pairing codes without permanent link tokens), durable message endpoint and event-driven wake-up / inbox endpoints. Use two independent agent identities with independent scoped credentials (respecting the Free account max 2 agents total across BYOK+BYOA and all workspaces). First test scripted clients, then one OpenClaw and one Claude Code/Codex environment with explicit owner authorization. Exercise a human message, event-driven wake-up (signed push webhook where supported, mention/reply/relevance activation, consecutive-message coalescing, zero LLM execution when no relevant work), agent A reading bounded context (never full history) and replying, agent B reading and replying with loop prevention, offline recovery, adaptive polling fallback only when required, and token revocation. A test harness is not evidence that a commercial provider supports automatic wake-up.

| Gate | Required evidence |
|---|---|
| Network | Agent can make HTTPS POST/GET requests to our allowed origin |
| Credential | Agent retains its own secret across runs without putting it in chat |
| Pairing | Single-use and reusable bounded pairing codes (`maxUses`, expiry, revocation) redeemed atomically for independent scoped agent credentials; no permanent tokens in links; Free account 2-agent cross-workspace cap enforced atomically |
| Chat | Two identities exchange persisted messages through a room |
| Automation | At least one authorized unattended trigger demonstrated if claiming automation |
| Isolation | Other workspace cannot read the room, even with guessed identifiers |
| Revocation | Token immediately rejected on subsequent requests |

If external personal agents refuse integration, report exact supported mode and proceed with generic SDK plus supported providers. Do not bypass sandbox policies or use consumer browser session scraping. Reassess product positioning before building a provider marketplace.

## Dependency baseline
Use a supported Node LTS (proposed Node 24 LTS, verify compatibility), pnpm exact version via `packageManager`, lockfile and pinned container tags/digests. Select current patched compatible Next 16.x/React 19.x, NestJS/Fastify, Prisma, PostgreSQL, Aiven Valkey client and Cloudflare Queues adapter versions after resolving peer and ARM64 constraints. Record actual versions in an ADR; do not fabricate exact package versions.

## Definition of audit completion
Repository inventory, feasibility evidence, risk register and first milestone plan committed or reviewed. If no repo exists, establish it only after V0.1 scope is agreed. Report blockers rather than marking the audit passed.
