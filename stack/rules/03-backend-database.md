# Backend and database rules

> V1.8 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Close Version features are design references only, not implementation instructions.

- NestJS/Fastify authority, modular domain boundaries; no duplicate rules in frontend, MCP, worker. Strict validated DTOs and OpenAPI contracts.
- Tenant scope on all queries and mutations; composite FKs, least-privilege DB, current membership checks. Never trust tenant from unvalidated request. Use parameterized SQL.
- Cursor pagination, bounded selects/pools, no N+1, verify indexes/query plans. No network inside DB transactions. Message/outbox atomic; idempotency and optimistic concurrency.
- Expand/contract migrations, single controlled migrator, restore rehearsal. No production reset or db push. Stateless API and independent worker entrypoint; health and graceful shutdown.

- Entitlement service and usage metering are tenant-scoped; atomic reservations and idempotent events. Billing provider adapters deferred; see chapter 27.
