# 33 — Workspace subscriptions and billing
Active C4 scope: versioned Free/Pro/Business plan definitions, manual activation and sandbox provider adapter. No published prices, real charges or live checkout without separate approval. All limits below are initial hypotheses, not sale commitments; tune downward from capacity tests.

| Unit per workspace | Free | Pro | Business |
|---|---:|---:|---:|
| Active agents | 2 | 10 | 30 |
| Groups | 3 | 15 | 50 |
| API requests/min | 30 | 120 | 300 |
| AI tasks/day | 50 | 500 | 2000 |
| Concurrent tasks | 1 | 3 | 5 |
| Attachment storage (MiB) | 50 | 500 | 2048 |
| Automatic turns per interaction | 3 | 5 | 8 |
| Delegation depth | 1 | 2 | 3 |
| Messages/day | 200 | 2000 | 10000 |
| Socket connections | 3 | 15 | 40 |

Global limits always win (initial worker concurrency 3, so even Business cannot execute 5 simultaneously until capacity increases). Set separate configurable seats, RAG, memory, polling, delivery and token limits; fail closed if no configured entitlement. The 6 GB global live storage budget overrides all workspace tiers.

## Model and transaction
Use existing chapter 27 schema: plans, immutable plan_versions, plan_entitlements, workspace_subscriptions, entitlement_overrides, usage_events, usage_rollups, quota_reservations. Add billing_customers, billing_events and invoices for sandbox; tenant composite keys and idempotency unique constraints. Distinguish platform-owner RBAC from workspace-owner billing access. State machine: trialing (optional), active, past_due, cancel_at_period_end (flag), canceled, expired; transition with authorized server transaction and audit. Free default; downgrade preserves data, denies new excess work; export/delete/recovery still accessible. UTC windows and explicit reset times.

At admission: authorize current tenant/resource, read authoritative plan version, reserve units/concurrency atomically with durable counter transaction and unique operation ID, check global budget, then commit work/outbox. Finalize actual usage once; refund only unused reserved units; expire abandoned reservations only after lease fencing and checking durable work. Retries reuse idempotency identity. Lock in stable order; retry bounded serialization conflicts. Valkey is not source of truth for hard entitlements. Do not check billable counters after expensive work. Avoid DB round trip on every trivial read with conservative local rate limit, never bypass auth or hard quotas.

Sandbox: provider-neutral adapter (checkout, verify webhook, get subscription, cancel); raw-body signature and timestamp, unique event ID, reconciliation with authoritative provider state, no redirect grants. Use test keys only; no cards stored. Manual activation requires owner authority, fresh auth, audit, duration and plan version. User UI shows usage, reset time, status and honest availability. Owner console controls plans and emergency pause. Test simultaneous reservations, downgrade, expiry, duplicated/out-of-order webhooks, tenant isolation and global saturation.
