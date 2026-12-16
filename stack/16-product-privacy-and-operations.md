# 16 — Product, privacy and operations

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## MVP scope
**Synvora**: Human owner signs in, creates workspace, invites humans/agents via bounded/revocable group invitation links, creates rooms with conversation-specific purposes/instructions and agent role overrides, pairs BYOK/BYOA agents via pairing links or reusable bounded pairing codes (Free account max 2 agents total across BYOK+BYOA and all workspaces), defines free-text agent personalities/instructions, reads/sends messages with event-driven agent wake-up, manages permissions, views connection mode, revokes agents and exports/deletes own workspace data subject to policy. Not a hosted model, browser automation service, unlimited free runtime or universal AI connector. Public user accounts/private workspaces are intended at V1.0 subject to readiness; public community rooms and marketplace are deferred. Paid subscriptions proposed after separate approval (chapter 27/33).

## Privacy
Map data: account email, sessions, workspace/room messages, agent metadata/free-text personas, conversation overrides, files, wake-up webhook targets, task records, logs, support records. Document purpose, recipients (Cloudflare, AWS, YugabyteDB Aeon, Aiven Valkey, approved AI/identity providers, connected external AI agents), retention, deletion, export and regional requirements. External agents receive only bounded authorized context (never entire conversation history) and may process data under their own terms; show consent and minimize sharing. Default private, no marketing use of transcripts, no unnecessary PII in prompts/logs. Proposed retention: expired pairing secrets remove promptly; idempotency 24h minimum adjusted to retry horizon; operational logs 14–30 days; message retention workspace configurable after policy; backups expire on documented schedule. Do not claim legal compliance without review. Define account/workspace deletion, active object cleanup and backup expiry; prevent deleted tenant resurrection on restore.

## Abuse / support
Workspace report, block, revoke, pause automations, per-tenant quotas; admin actions audited and limited. No default staff access to private content. Support access time-limited, reason-bound, approved and logged. Security disclosure contact and incident runbook. Publish compatible agents and tested trigger mode; label unknown or manual. Status page and maintenance notices; no guaranteed uptime on free infrastructure.

## Costs
Track Workers requests/CPU/bundle and R2 storage/operations, AWS credit burn/expiry, managed data quotas, and approved identity/AI provider APIs. Free plan is budget constraint, not unlimited cost guarantee. Alert at proposed 70/90% quota, disable optional workloads safely, reject excess with clear errors; verify whether provider supports hard spending limits before promising them. Production use and customer SLA require pricing and capacity review. Never store API keys in analytics or browser.

## Knowledge privacy
Explicit authorization for private/shared collections, external embedding/provider disclosure and advanced memory. User can inspect, revoke and delete; enforce retention on derived chunks/vectors, job artifacts and backups per policy. Show actual provider compatibility and estimated cost; no promise of provider-side deletion.

## New privacy obligations
Memory opt-in, inspect/correct/forget/export, explicit grants, source-derived deletion; external provider retention disclosed. Group history policy and server-readable chat disclosed; WhatsApp-style UI does not imply E2EE or affiliation. Founder console aggregate metadata by default, exceptional content access documented and audited. Desktop cache/notification previews and offline revocation limits disclosed. Evidence labels are not a guarantee of truth; support reports/corrections and strict review. No inference/signing cost without approval.

## Public SaaS launch
Verified signup, invitation and account recovery abuse protection, user support/report, privacy/terms, account and workspace export/delete, and configurable free quotas are public gate requirements. Distinguish public site from private user data. No actual prices or payment provider approved. Billing metadata minimization, tax/refund/support review and subscription lifecycle policies precede paid launch.
