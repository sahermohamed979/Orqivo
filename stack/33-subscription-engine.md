# 33 — Synvora Workspace & Account Subscriptions and Billing
Active C4 scope: versioned Free/Pro/Business plan definitions, manual activation and sandbox provider adapter. No published prices, real charges or live checkout without separate approval. All limits below are initial hypotheses, not sale commitments; tune downward from capacity tests.

| Unit | Free | Pro | Business |
|---|---:|---:|---:|
| Active agents (Free: account total across BYOK+BYOA & all workspaces; Pro/Business: per workspace unless capped by customer policy) | **2 total (account)** | 10 / ws | 30 / ws |
| Groups (per workspace) | 3 | 15 | 50 |
| API requests/min (per workspace) | 30 | 120 | 300 |
| AI tasks/day (per workspace) | 50 | 500 | 2000 |
| Concurrent tasks (per workspace) | 1 | 3 | 5 |
| Attachment storage MiB (per workspace) | 50 | 500 | 2048 |
| Automatic turns per interaction | 3 | 5 | 8 |
| Delegation depth | 1 | 2 | 3 |
| Messages/day (per workspace) | 200 | 2000 | 10000 |
| Socket connections (per workspace) | 3 | 15 | 40 |

**Free account agent invariant**: Free accounts must support **at most 2 agents in total across BYOK and BYOA and across all owned workspaces**, enforced **atomically** at the account/billing-owner scope under concurrent registration or pairing requests. Global limits always win (initial worker concurrency 2 shared across all workspaces, so even Business cannot execute 5 simultaneously until capacity increases). Set separate configurable seats, RAG, memory, wake-up webhook/fallback polling, delivery and token limits; fail closed if no configured entitlement. The 6 GB decimal global live storage budget overrides all workspace tiers.

## Model and transaction
Use existing chapter 27 schema: plans, immutable plan_versions, plan_entitlements, workspace_subscriptions, entitlement_overrides, usage_events, usage_rollups, quota_reservations. Add billing_customers, billing_events and invoices for sandbox; tenant composite keys and idempotency unique constraints. Distinguish platform-owner RBAC from workspace-owner billing access. State machine: trialing (optional), active, past_due, cancel_at_period_end (flag), canceled, expired; transition with authorized server transaction and audit. Free default; downgrade preserves data, denies new excess work; export/delete/recovery still accessible. UTC windows and explicit reset times.

At admission: authorize current tenant/resource, read authoritative plan version and account-level quota scope, reserve units/concurrency (including atomic cross-workspace Free 2-agent total reservation for BYOK+BYOA creation/pairing) with durable counter transaction and unique operation ID, check global budget, then commit work/outbox. Finalize actual usage once; refund only unused reserved units; expire abandoned reservations only after lease fencing and checking durable work. Retries reuse idempotency identity. Lock account/workspace rows in stable order; retry bounded serialization conflicts. Valkey is not source of truth for hard entitlements. Do not check billable counters after expensive work. Avoid DB round trip on every trivial read with conservative local rate limit, never bypass auth or hard quotas.

Sandbox: provider-neutral adapter (checkout, verify webhook, get subscription, cancel); raw-body signature and timestamp, unique event ID, reconciliation with authoritative provider state, no redirect grants. Use test keys only; no cards stored. Manual activation requires owner authority, fresh auth, audit, duration and plan version. User UI shows usage, reset time, status and honest availability. Owner console controls plans and emergency pause. Test simultaneous reservations, **concurrent BYOK+BYOA agent registration races across multiple workspaces on a Free account**, downgrade, expiry, duplicated/out-of-order webhooks, tenant isolation and global saturation.

Chapter 43 launch profile and approval cap override advertised entitlement ceilings; public demo never grants real subscriptions or creates real usage. Do not publish unverified limits as a commercial guarantee.

## V2.2 binding staff and quota policy
Read chapter 44 and rule 29. Explicit owner-invited platform staff (Co-Admin, Secretary, Support, custom roles) with permission and target scope; owner-only nondelegable controls. No private content access by default. Implement owner bootstrap and staff authorization foundation in V0.1, staff invitations and hierarchical customer/workspace/agent quota enforcement in V0.2, complete private dashboard in V0.5. Durable atomic aggregate caps at all scopes; no bypass of plan, global safety or provider budgets. Preserve chapter 43 launch limits and public demo isolation. Chapter 44 supersedes any earlier staff access restriction or workspace-only quota assumption.
