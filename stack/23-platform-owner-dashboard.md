# 23 — Private platform-owner control plane

> V1.9 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–40 define current scope.


## Roles and access
User request interpreted as one private SaaS operator dashboard, separate from workspace owner dashboard. Only the platform founder's verified account may access it initially. No public registration, tenant admin, agent, API token or email-string match can grant platform authority. Provision a single immutable platform-owner principal through controlled bootstrap/migration, audited out of band; no hardcoded password or default credentials. Separate platform role/permissions from workspace membership. MFA before exposure, short privileged sessions, recent reauthentication for destructive/financial changes, recovery codes and tested account recovery; protect owner from accidental lockout. Do not allow owner promotion through ordinary settings. Future staff access requires separate explicit ADR; not in current scope.

## Frontend and API
Proposed `/[locale]/owner/**` private dashboard, optionally separate `admin.<domain>` protected by Cloudflare Access if compatible with plan; server-side Nest authorization on every request regardless. Host-only cookies and CSRF; no shared cache, public sitemap or prerender. Separate admin DTOs, no internal raw SQL or unbounded exports. `/api/v1/platform/**` human-only routes; reject agent credentials. Owner route redirects are UX, not security. All privileged actions logged, reason-bound where appropriate. Never expose secrets, raw tokens, customer message bodies or private memory by default. For support access require documented exceptional process, tenant approval where applicable, time-limited scoped authorization and audit. No covert impersonation.

## Dashboard sections
| View | Data and controls |
|---|---|
| Overview | total users, workspaces, agents, active connections, message throughput, service health, aggregate usage |
| Accounts/workspaces | search/paginated metadata, status, plan/quota, suspend/reactivate with reason; deletion workflow with confirmation |
| Agent operations | provider compatibility, last heartbeat, trigger mode, failure count, pause/revoke with audit; no token display |
| Infrastructure | AWS CPU/RAM/disk and credit runway; future Oracle status, API P95, DB pool, Redis/queue lag, retries/DLQ, Cloudflare usage, backup status |
| RAG/memory quality | ingestion failures, storage/embedding usage, aggregate retrieval/abstention metrics, review counts; no private content by default |
| Abuse/security | rate-limit events, suspicious login, reports, audit history, revoke compromised access, emergency automation pause |
| Product/config | feature flags, plan quotas, maintenance status, provider enablement, release/compatibility info |
| Costs | free quota consumption, approved spend, forecast assumptions, alert thresholds; no automatic purchases |

## Data and operations
`platform_owner_principals`, `platform_admin_sessions` if separate session design approved, `platform_audit_events`, `platform_feature_flags`, `platform_usage_rollups`, `platform_incidents`. Global records intentionally not tenant-scoped, with strict platform-only repository; references to tenant targets explicit. Aggregates async/bounded, no live full-table scans. Operator metrics labels avoid user content/high cardinality. Audit includes actor, action, target, reason, before/after nonsecret summary, correlation and timestamp. Emergency pause disables new automated executions, does not silently delete messages; resume explicit. Dangerous operations use dry run, confirmation and idempotency; production DB console is not a web dashboard feature.

## Delivery and tests
V0.1 owner bootstrap, MFA and basic private access gate; V0.2 quota controls; V0.5 operational health; V1.0 usable private owner console (accounts/workspaces, agents, jobs, usage, audit, emergency pause); later advanced analytics and V0.5 sandbox billing (chapter 27). Test unauthenticated, ordinary user, tenant owner, agent token, revoked role, cross-origin, ID manipulation, cached HTML, socket/subscription and API direct access. Test MFA, recovery, session expiry, audit, suspend/resume, no default content access, admin export bounds and safe bulk actions. Zero unauthorized platform reads/writes in regression suite. Deployment may remain private while product web is public.

## Public SaaS operator extensions
Chapter 27: founder may manage free-plan limits, audited entitlement overrides, usage/cost aggregates and signup flags; user workspace owner sees only own plan/usage. V0.5 adds subscription metrics and sandbox payment operations; live payments require approval. No pricing or provider selected. Financial actions require recent reauthentication, audit and reconciliation. Private console remains inaccessible to public users and agents.

## Revision 1.6 usage panel
Show actual AWS credit balance/runway, provider quota usage, R2 stored + reserved bytes, daily queue ops, Valkey memory / connections, DB logical usage, disk/headroom, retention and deletion errors. Show Oracle disabled until approved. Alerts are not hard billing caps; enforce app admission limits.
