# 12 — Database and multitenancy

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Core relational model
Use PostgreSQL + Prisma; SQL migrations for constraints/indexes not represented safely by ORM. UUID (UUIDv7 if tested) for identity, UTC timestamps; durable sequences for ordering. Every tenant-owned table includes workspace_id. Use composite unique `(workspace_id,id)` and foreign keys across workspace-scoped relations; do not rely on globally unique IDs alone.

| Entity | Key fields / constraints |
|---|---|
| users, sessions | normalized unique email; session digest, expiry, revocation |
| workspaces, workspace_members | owner, status; unique workspace+user, role |
| agents, agent_tokens, pairing_codes | owner account ref, `kind` (`BYOK`\|`BYOA`), capabilities, scope; independent hashed scoped credential per agent; pairing code digest, `max_uses`, `used_count`, expiry, revocation (no permanent tokens in links) |
| rooms, room_members, room_agent_configs | workspace, type, sequence counter, `purpose`, `instructions`; human/agent membership unique; per-conversation agent role/instruction overrides (never grants authority) |
| messages, message_changes | room, sender principal, seq, body, version, tombstone; unique room+seq |
| mentions, read_markers | message/principal refs; unique room+principal read marker |
| attachments | tenant, object key unique, state, size, checksum, uploader |
| outbox_events, processed_events | event id; consumer+event uniqueness; lease/attempt |
| agent_deliveries, webhook_deliveries | recipient, event, delivery seq, coalescing batch/window, ACK/state, retry/lease; unique recipient+event |
| idempotency_keys | tenant+actor+operation+key unique; request hash, result ref, expiry |
| tasks, task_dependencies, task_events | assignee, version, deadline, priority, state, dependency edges |
| approvals, schedules, schedule_runs | bound payload digest, expiry; unique schedule+scheduled instant |
| audit_logs, notifications | actor, action, target, correlation, timestamp; minimal metadata |

Principal model: explicit user or agent discriminant with database-enforced valid reference (separate nullable FKs plus XOR check, or a principals table with typed ownership). Avoid unchecked polymorphic IDs. Separate platform administrators from tenant roles. No cross-tenant memberships or implicit agent transfer.

## Index and query plan
Messages `(workspace_id,room_id,seq DESC)`; change stream `(workspace_id,room_id,change_seq)` for cursor pagination and delta sync (never load/send entire conversation history to agents); account-level agent count `(owner_account_id,status)` for atomic Free 2-agent total cap across BYOK+BYOA and all workspaces; active `pairing_codes` & `group_invites` `(code_hash,status,expires_at)` with atomic redemption check; room overrides `(workspace_id,room_id,agent_id)`; deliveries `(agent_id,delivery_seq)` plus partial pending/next-attempt index; tasks `(workspace_id,assignee_id,status,updated_at)`; outbox pending `(next_attempt_at,created_at)` partial; membership unique and reverse lookup; audit `(workspace_id,created_at DESC,id)`. Verify query plans with realistic data; indexes add write costs. Cursor paging only for large lists. Bounded connection pool per replica; do not use unbounded transactions or network calls inside transaction. Primary for read-after-write. Archive/partition after measurements and check uniqueness/FK constraints.

## Tenant enforcement
Repository functions require authorized tenant context and explicitly filter scope. Composite foreign keys guard association. Optional RLS defense-in-depth after verified transaction-local context with pooled connections; use non-owner runtime role, no BYPASSRLS, test rollback and concurrent tenant switching. Never set tenant from unvalidated header or trust cached membership for writes. Separate migration/admin credentials. Include tenant+visibility in safe cache keys; private user data generally not shared-cached. Soft-delete/tombstone policy documented; account/workspace deletion has verified retention workflow. Test raw SQL and worker paths as well as ORM.

## Schema migration policy
Expand (add compatible nullable column/table), backfill in bounded jobs, switch reads/writes, then contract after old version retired. Review locks, indexes and migration safety; run controlled single migrator; backup and restore rehearsal. No destructive reset or `db push` against production. Use optimistic version checks for task edits and monotonic transitions; message + outbox one transaction. Durable dedup persists across Aiven Valkey loss. Retention/pruning requires cursor expiry and audit/privacy policy.

## Profile and retrieval schema
Chapter 20 adds versioned profiles, collections, grants, documents/revisions, chunks/embeddings, ingestion jobs and retrieval audit, basic memory (V0.5), advanced semantic memory later. Use tenant composite FKs and explicit collection grants, model-specific vector dimensions, safe SQL, active revision filters and immediate revocation checks. Grant filters apply before any content leaves DB. Profile/version/knowledge relationships must never cross tenants.

## Revision 1.2 additional entities
Use chapters 21–25 canonical entity details: memory_entries/revisions/proposals/grants/embeddings/tombstones; evidence_receipts, result_claims, claim_evidence_links, verification_runs, review_items; room_member_preferences, room_invites, replies/reactions, join sequence and history boundary, device_sessions. All tenant-owned relations use composite FKs and explicit scope. Platform_owner_principals/platform_audit_events/platform_feature_flags/platform_usage_rollups/platform_incidents are global control-plane records with dedicated owner-only repositories, not tenant roles or a bypass of tenant privacy. PostgreSQL remains source of truth; desktop cache never authoritative. Migrate incrementally at each release gate.

## SaaS entitlement and UI preferences
Chapter 27 + 33 + 44 canonical schema: plans/plan_versions/plan_entitlements, workspace_subscriptions, entitlement_overrides, usage_events/rollups and quota_reservations. Global catalog writes owner-only; **Free account active-agent limit (max 2 agents total across BYOK+BYOA and all workspaces) is enforced atomically at account/billing-owner scope under concurrency**; unique event IDs and nonnegative atomic reservations. Sandbox payment event/customer/invoice references active V0.5; live payments remain deferred. Theme preference scoped to user/device, rail order to user/workspace; no shared cross-tenant navigation cache. Test concurrency and downgrade behavior.

## Revision 1.6 storage discipline
Use Aeon Serverless Postgres after compatibility tests (chapter 30). Store normalized text and metadata only; no base64 or file blobs, no duplicated payloads across outbox/tasks/memory. Bound rows, context, indexed fields, vectors, retention and backup size. Tenant-scoped quotas and deletion jobs are mandatory. Validate RLS, transaction isolation, leases, pgvector, Prisma migration and restore against actual provider before release.

## V2.2 binding staff and quota policy
Read chapter 44 and rule 29. Explicit owner-invited platform staff (Co-Admin, Secretary, Support, custom roles) with permission and target scope; owner-only nondelegable controls. No private content access by default. Implement owner bootstrap and staff authorization foundation in V0.1, staff invitations and hierarchical customer/workspace/agent quota enforcement in V0.2, complete private dashboard in V0.5. Durable atomic aggregate caps at all scopes; no bypass of plan, global safety or provider budgets. Preserve chapter 43 launch limits and public demo isolation. Chapter 44 supersedes any earlier staff access restriction or workspace-only quota assumption.
