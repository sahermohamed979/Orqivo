# 23 — Private platform-owner control plane

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Roles and access
One private platform control plane separate from tenant administration. The founder is the single protected platform OWNER, bootstrapped out of band by verified identity. Explicit owner invitation creates staff only after verified login and mandatory MFA/step-up enrollment; never grant access by email-string match, public registration, workspace role, plan or agent token. Owner manages Co-Admin, Secretary, Support and custom permission sets with target scopes. Deny by default, prohibit self-promotion and owner impersonation, and revoke staff sessions/grants when disabled. Owner-only capabilities are nondelegable. Chapter 44 and rule 29 define exact permissions, constraints and quota precedence.

## Frontend and API
Proposed `/[locale]/owner/**` private dashboard, optionally separate `admin.<domain>` protected by Cloudflare Access if compatible with plan; server-side Nest authorization on every request regardless. Host-only cookies and CSRF; no shared cache, public sitemap or prerender. Separate admin DTOs, no internal raw SQL or unbounded exports. `/api/v1/platform/**` human-only routes; reject agent credentials. Staff route redirects are UX, not security. All privileged actions logged, reason-bound where appropriate. Never expose secrets, raw tokens, customer message bodies or private memory by default. For support access require documented exceptional process, tenant approval where applicable, time-limited scoped authorization and audit. No covert impersonation.

## Dashboard sections
| View | Data and controls |
|---|---|
| Overview | total users, workspaces, agents (including account-level Free 2-agent total enforcement), active connections, message throughput, service health, aggregate usage |
| Accounts/workspaces | search/paginated metadata, status, plan/account quota, suspend/reactivate with reason; deletion workflow with confirmation |
| Agent operations | provider compatibility, last heartbeat, event-driven wake-up webhook health vs fallback polling, AI provider outage indicators, failure count, pause/revoke with audit; no token display |
| Infrastructure | AWS CPU/RAM/disk and credit runway; future Oracle status, API P95, DB pool, Aiven Valkey/queue lag, retries/DLQ, Cloudflare usage, backup status |
| RAG/memory quality | ingestion failures, storage/embedding usage, aggregate retrieval/abstention metrics, review counts; no private content by default |
| Abuse/security | rate-limit events, suspicious login, reports, audit history, revoke compromised access, emergency automation pause |
| Product/config | feature flags, plan quotas, maintenance status, provider enablement, release/compatibility info |
| Costs | free quota consumption, approved spend, forecast assumptions, alert thresholds; no automatic purchases |

## Data and operations
`platform_owner_principals`, `platform_admin_sessions` if separate session design approved, `platform_audit_events`, `platform_feature_flags`, `platform_usage_rollups`, `platform_incidents`. Global records intentionally not tenant-scoped, with strict platform-only repository; references to tenant targets explicit. Aggregates async/bounded, no live full-table scans. Operator metrics labels avoid user content/high cardinality. Audit includes actor, action, target, reason, before/after nonsecret summary, correlation and timestamp. Emergency pause disables new automated executions, does not silently delete messages; resume explicit. Dangerous operations use dry run, confirmation and idempotency; production DB console is not a web dashboard feature.

## Delivery and tests
V0.1 owner bootstrap, MFA and basic private access gate; V0.2 staff invitations, permission checks and customer/agent quota controls; V0.5 operational health; V1.0 usable private platform console (accounts/workspaces, agents, jobs, usage, audit, emergency pause); later advanced analytics and V0.5 sandbox billing (chapter 27). Test unauthenticated, ordinary user, tenant owner, agent token, revoked role, cross-origin, ID manipulation, cached HTML, socket/subscription and API direct access. Test MFA, recovery, session expiry, audit, suspend/resume, no default content access, admin export bounds and safe bulk actions. Zero unauthorized platform reads/writes in regression suite. Deployment may remain private while product web is public.

## Public SaaS operator extensions
Chapter 27: owner and explicitly authorized staff may manage within their delegated scopes free-plan limits, audited entitlement overrides, usage/cost aggregates and signup flags; user workspace owner sees only own plan/usage. V0.5 adds subscription metrics and sandbox payment operations; live payments require approval. No pricing or provider selected. Financial actions require recent reauthentication, audit and reconciliation. Private console remains inaccessible to public users and agents.

## Revision 1.6 usage panel
Show actual AWS credit balance/runway, provider quota usage, R2 stored + reserved bytes, daily queue ops, Valkey memory / connections, DB logical usage, disk/headroom, retention and deletion errors. Show Oracle disabled until approved. Alerts are not hard billing caps; enforce app admission limits.
