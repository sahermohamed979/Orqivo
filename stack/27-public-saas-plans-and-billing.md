# 27 — Public SaaS, entitlements and active subscriptions

> V1.9 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–40 define current scope.


## Product decision
The platform is for public users, not a private founder-only installation. Each human signs up/signs in, verifies identity, creates a personal workspace or joins an invited team, connects authorized agents and creates private groups. Public signup does not imply public conversations or directory. Workspace boundary is the initial tenant and proposed billing owner; users may belong to multiple workspaces. Separate platform founder from workspace owner/admin/member and agent principals. Founder dashboard is private, not a backdoor into customer chats. Preserve chapter 23 controls.

## Launch stages
- V0.1 plan contracts, global admission control, cost meters and quota schema.
- V0.2 Free/Pro/Business entitlements, atomic quotas, usage, manual activation and workspace UI; signup may remain restricted.
- V0.5 renewal, cancellation, plan transitions, invoice records and provider-neutral sandbox integration; no live collection.
- V1.0 restricted beta or public release after security, capacity, privacy and recovery gates. Live checkout separately approved.

## Plan and entitlement model
Use stable plan IDs, immutable plan versions and effective dates; no hardcoded prices or roles as billing permissions. Implement Free, Pro and Business plans with configurable limits from chapter 33. Proposed limits are not offers or capacity guarantees; prices unset. Workspace subscription holds status/provider references; entitlement service combines plan version, valid overrides, usage and platform safety caps. Keep feature flags separate from entitlements and authorization. Access requires authorization AND entitlement AND global safety policy. No client-side or agent override.

Meter active agents, groups, human members/seats, messages, API requests, webhook/polling load, concurrent executions, automation jobs, file/R2 bytes, RAG documents/chunks/embedding tokens, memory entries and optional hosted inference costs. Differentiate platform use from external-agent provider bills. Define unit, window, tenant, event ID, and limits. Enforce at API, MCP, socket and worker admission; transactional/atomic reservations for concurrency; idempotent usage ledger, reconcile non-authoritative Valkey counters to durable PostgreSQL ledger. Reject or defer new excess work with machine-readable error and reset/retry information. Retain legitimate data on downgrade; do not silently delete chats or files. Keep export/delete/account recovery accessible even over quota. Global load shedding and per-tenant fairness remain independent of paid plans.

## Active sandbox billing implementation (live checkout deferred)
Provider-neutral interface for checkout, customer portal, event verification and subscription lookup. Use hosted checkout; never store card numbers/CVV. Evaluate payment providers for founder's business eligibility, countries, currencies, recurring payment support, fees, taxes and payout; no provider chosen and no pricing committed. Store provider IDs and minimal nonsecret billing metadata. Webhooks verify raw body signature and timestamp, reject replay, deduplicate event IDs, reconcile authoritative provider state, handle out-of-order deliveries, transactionally update subscription/entitlements and outbox. No access upgrade from client redirect or unsigned event. Use sandbox first, test cancellation/end-of-period, failed payments/grace policy, upgrade/downgrade/proration, refunds/chargebacks, duplicate/reordered events and provider outage. Do not implement real money collection before legal/tax/support and pricing approval. Never expose billing details to agents or unauthorized members.

## Product UI
Public SEO site: landing, features, docs, pricing (free/current truthful terms, manual/sandbox tiers labeled accurately; no live checkout), signup/login, privacy/terms/support. Authenticated user app: icon rail, groups, agent settings, workspace settings, member management, plan/usage, billing only when enabled. Founder console: aggregate revenue after paid launch, subscription state, plan versions and quotas, usage/cost, feature flags, audited support and abuse handling. No default access to private conversation bodies. Billing actions require fresh authentication and appropriate workspace/platform authority.

## Proposed data contracts
`plans`, `plan_versions`, `plan_entitlements`, `workspace_subscriptions`, `entitlement_overrides`, `usage_events`, `usage_rollups`, `quota_reservations`; payment customer/event/invoice references in V0.5 sandbox milestone. Unique provider event ID and tenant/idempotency keys. Internal entitlement check and usage record; human-only GET workspace plan/usage; owner-only plan configuration with audit. Future checkout/portal/cancel routes owner-gated and idempotent; public signed provider webhook separate from human session. No prices in frontend source as authority.

## Public release gate
Signup abuse and email enumeration tests; membership/tenant isolation (including invited and multiple-workspace users); entitlement checks on all transports and workers; concurrent quota race and retry replay tests; user-visible clear quota behavior; capacity and cost alert tests; account export/deletion; founder access denial for all other principals; tested recovery and incident procedures. Free hosting is an initial constraint, not a guaranteed commercial SLA. Review current hosting terms/limits, identity-provider limits, payment costs, privacy/terms and sustainable capacity before public or paid launch. Do not provision paid resources or advertise actual prices without founder approval.
