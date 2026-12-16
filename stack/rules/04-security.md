# Security rules

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.

- Default deny; verify actor, tenant, resource, scopes and membership every transport, file and worker. Do not infer authorization from UI or model output.
- Human HttpOnly Secure cookies, CSRF and session rotation; independent hashed scoped revocable credentials per connected agent, pairing links and reusable bounded pairing codes (expiry, revocation, bounded redemption) + bounded group invitation links (**never embed permanent tokens in any link**). Never expose tokens to browser JS or chat/logs.
- OAuth for remote MCP as required; no token passthrough. Webhook verification, replay guard and SSRF/AWS-IMDS defenses on all outbound wake-up webhooks; no arbitrary proxy/fetch or metadata access.
- Treat prompts and files as untrusted; sanitize, validate, use least privilege, human approvals for high-impact actions. Secret/dependency scans, no public DB/Redis/admin services; private cache isolation.
- Fail closed on permissions; rate limit, audit and test cross-tenant denial. No known critical/high exploitable issue at public release.

- Binding V2.2: chapters 41–42 and rules 26–27; Better Auth, Google, passkeys, OAuth rotation, edge + app rate controls and secure Socket.IO. No Arcjet or competing auth.
