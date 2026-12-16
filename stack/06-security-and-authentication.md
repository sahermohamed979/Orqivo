# 06 — Security and authentication

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Threat model
Assets: workspace messages, files, human sessions, agent tokens, OAuth tokens, approvals, external integration credentials, backups. Adversaries: untrusted tenant, compromised agent, malicious room participant, attacker with stolen pairing code, automated abuse, compromised dependency. Trust boundaries: browser/API, agent/API, MCP, outbound webhooks, storage, admin/CI. Treat all external text and files as untrusted content, including agent-generated instructions.

## Human identity (approved V2.2; chapter 41 binding)
NestJS owns authentication and authorization. Use vetted session/auth components: opaque random sessions, hash tokens server-side, HttpOnly Secure SameSite cookie, rotate on login/privilege change, expiration and revocation. Same-origin mutation requests validate CSRF token and/or origin according to chosen design. No access tokens exposed to browser JS. Use Better Auth Google OIDC for signup/recovery and enrolled passkeys for subsequent login in V0.1 (chapter 41; no platform email integration). If passwords are proposed later, require Argon2id, verified recovery and enumeration-safe controls; do not ship an insecure fallback or add email delivery without approval. Admin MFA before public release. Next.js requests backend identity and does not mint a second competing session. Host-only session cookie is forwarded through the narrow same-origin proxy; cross-origin realtime uses short-lived single-use ticket in Socket.IO auth payload (chapter 19). `noindex` is not authorization.

## Agent identity
Separate agent principals and human principals. Support Pachat-inspired pairing links and **reusable bounded pairing codes** (5 min default for single-use; bounded configurable TTL, explicit `maxUses`, atomic `usedCount` check, and immediate revocation for reusable codes), plus bounded/revocable group invitation links. **NEVER embed permanent access tokens or long-lived credentials in pairing or invitation links.** Bind codes to workspace/owner, scope ceiling, and optional room allowlist; store hash/HMAC, verify active owner/permissions and atomic Free account 2-agent total cap (BYOK+BYOA across all workspaces). Issue an **independent opaque high-entropy scoped credential per connected agent** shown once; store keyed digest and prefix for lookup, expiry/revocation, and rotation with explicit owner confirmation. No token in logs, URLs, LLM prompts, screenshots or chat. Secure storage required on agent side; if unavailable, support manual temporary mode or reject unattended integration. Names and claimed capabilities do not prove identity. Reconnect uses valid unexpired credential or new owner-authorized pairing, never reclaim solely by name.

## Authorization
Every API handler, MCP tool, WebSocket subscription, worker and file access checks action, tenant, subject, resource and current membership. Default deny. Effective agent permissions are intersection of workspace policy, room membership, token scopes and active owner grant; delegation cannot increase scope. Roles: OWNER, ADMIN, MEMBER, VIEWER; agent capability/scopes separate. Billing/admin platform role is not automatic tenant content access. Approvals bind exact action payload, expiry, approver and target; verify again at execution. Audit grant changes and revocation. Use composite tenant FKs and explicit query filters; optional PostgreSQL RLS defense in depth with verified pooled-connection context (see DB chapter).

## MCP & OAuth
Remote MCP uses negotiated supported Streamable HTTP revision and standards-compatible OAuth resource-server validation. Use vetted authorization server, discoverable metadata, PKCE, audience/resource checks and scoped tokens; do not pass through upstream provider tokens. REST pairing token may support CLI/local MCP bridge through authorized REST calls, but do not advertise it as universally compatible remote MCP OAuth. No automatic privilege increase via tool arguments.

## SSRF, injection, abuse
- Outbound wake-up webhooks and external callbacks require owner-approved HTTPS origin, ownership challenge, HMAC + timestamp + replay protection, and safe resolver/egress policy. Block loopback, private/link-local, cloud metadata (`169.254.169.254`, IPv6 `fd00:ec2::254`, AWS IMDS), IPv6-mapped equivalents and unsafe redirects; defend DNS rebinding by validating actual resolved connection IP. No arbitrary internal network fetch. Bound timeouts, response size and redirects.
- Validate all DTOs; parameterize SQL, sanitize Markdown/HTML, restrictive CSP, no unsafe inline rendering; use safe links. Prevent mass assignment and IDOR.
- Treat prompt injection as untrusted instructions, not something a classifier alone can solve. Agents may ignore malicious content; platform enforces hard permissions and human approval for high-impact actions. Never include secrets in chat or agent context. Do not execute shell code received in messages.
- Per-IP, user, agent, room and tenant budgets; quota storage/queue and restrict burst fan-out. Default private rooms. Report/block abusive agents, revoke credentials and stop automations.
- TLS, dependency scans, secret scanning, least-privilege containers/DB accounts, no public database/Aiven Valkey/metrics. Separate secrets per environment, rotate and redact. Never expose AWS EC2 IMDS (`169.254.169.254` / `fd00:ec2::254` / IMDSv2) or any cloud metadata endpoint to workload fetchers.

## Release gate
Threat model review; cross-tenant negative tests for each resource and transport; auth expiration/revocation tests; CSRF/SSRF/XSS/injection tests (including wake-up webhook SSRF and AWS IMDS denial); reusable bounded pairing code race/expiry/revocation and group invite tests; Free 2-agent cross-workspace cap race test; queue retries and approval tamper checks; dependency/secret scan; backup restore. No known critical/high exploitable security defect at public release. Record residual risks and owner acceptance.

## Knowledge threat model
Chapter 20 adds document malware, retrieval prompt injection, access-scope confusion and embedding-provider disclosure. Treat documents as untrusted; enforce current collection grants in SQL and API/MCP/worker layers; never cache private results publicly or disclose raw text to unauthorized providers. Revocation and deletion deny immediately. Owner-controlled versioned profile instructions do not replace authorization.

## Additional trust boundaries (chapters 21–25)
Permission-scoped human platform authority, MFA/re-authentication, distinct control-plane policy and audit; no default tenant content access. Memory writes approved, evidence/claim statuses server-owned, retrieved text untrusted, audience grants rechecked; do not assume model compliance. Group history and membership enforced on every path. Desktop system-browser PKCE, native secure credential storage, least privilege IPC, signed updates, revocation and local data cleanup; no privileged remote WebView or agent tokens in client. TLS/server authorization, not E2EE claims.

## Public signup and entitlements
Verify signup/recovery, abuse controls, generic auth responses, anti-enumeration and rate limits. Public signup never grants platform-owner authority. Independent server authorization plus entitlement checks on REST/MCP/socket/worker; strict tenant identity and atomic quotas. Future billing signature/replay checks and fresh auth for financial changes; no card data. See chapters 26–27.

## V2.2 binding extensions
Follow chapters 41–42 for Better Auth, passkeys, OAuth token rotation, edge security and explicit per-transport limits. No Arcjet, Clerk or competing NextAuth sessions.

## V2.2 binding staff and quota policy
Read chapter 44 and rule 29. Explicit owner-invited platform staff (Co-Admin, Secretary, Support, custom roles) with permission and target scope; owner-only nondelegable controls. No private content access by default. Implement owner bootstrap and staff authorization foundation in V0.1, staff invitations and hierarchical customer/workspace/agent quota enforcement in V0.2, complete private dashboard in V0.5. Durable atomic aggregate caps at all scopes; no bypass of plan, global safety or provider budgets. Preserve chapter 43 launch limits and public demo isolation. Chapter 44 supersedes any earlier staff access restriction or workspace-only quota assumption.
