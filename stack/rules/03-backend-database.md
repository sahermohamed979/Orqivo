# Backend and database rules

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.

- NestJS/Fastify authority, modular domain boundaries; no duplicate rules in frontend, MCP, worker. Strict validated DTOs and OpenAPI contracts.
- Tenant scope on all queries and mutations; composite FKs, least-privilege DB, current membership checks. Never trust tenant from unvalidated request. Use parameterized SQL.
- Cursor pagination, bounded selects/pools, no N+1, verify indexes/query plans. No network inside DB transactions. Message/outbox atomic; idempotency and optimistic concurrency.
- Expand/contract migrations, single controlled migrator, restore rehearsal. No production reset or db push. Stateless API and independent worker entrypoint; health and graceful shutdown.

- Entitlement service and usage metering are tenant-scoped; atomic reservations and idempotent events. Sandbox billing provider adapters V0.5; live payment deferred; see chapter 27.
