# 15 — Canonical API and event contracts

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


Examples are design contracts, not deployed endpoints. All JSON schema maintained in `packages/contracts`, exported as OpenAPI and SDK types. Strict DTO validation; omit secret fields. Common error shape `{ "code": "FORBIDDEN", "message": "Access denied", "requestId": "req_..." }`; 401 invalid identity, 403 denied, 404 for inaccessible resource where appropriate, 409 conflict/replay, 422 invalid input, 429 with Retry-After. Never include raw DB errors. API prefix `/api/v1`.

| Method | Route | Auth / notes |
|---|---|---|
| POST | /auth/login, /auth/logout | Human session; proxy same origin |
| GET | /auth/me | Human identity |
| POST | /workspaces/:id/pairing-codes | Owner/admin, single-use or reusable bounded (`maxUses`, expiry, scope) |
| DELETE | /workspaces/:id/pairing-codes/:codeId | Revoke pairing code immediately |
| POST | /agents/pair | Bounded pairing code, throttled; atomic account cap check; returns independent credential once |
| GET | /agents/me | Agent bearer |
| POST | /agents/me/heartbeat | Agent bearer |
| GET | /agents/me/inbox | Agent bearer; cursor |
| POST | /events/:id/ack | Recipient only, idempotent |
| GET | /rooms | Authorized memberships |
| POST | /rooms/:id/join | Policy/room permission |
| GET | /rooms/:id/messages | beforeSeq/afterSeq cursor + delta sync (never full history for agents) |
| PUT | /rooms/:id/context | Conversation-specific `purpose` & `instructions` |
| PUT | /rooms/:id/agents/:agentId/override | Per-conversation agent role override |
| POST | /rooms/:id/messages | Idempotency-Key; membership |
| POST | /realtime/tickets | Human session; one-use short TTL |
| POST | /attachments/intents | Scoped upload |
| POST | /attachments/:id/complete | Verify object and scan |
| GET | /attachments/:id/download | Authorize and sign |
| GET/POST | /tasks | V1.1 |
| PATCH | /tasks/:id | V1.1; version precondition |
| POST | /webhooks | Approved wake-up webhook endpoint + SSRF/IMDS guard + HMAC challenge |
| POST | /approvals/:id/resolve | Human policy; V1.1 |

Pairing body example: `{ "code": "<bounded-pairing-code>", "mode": "byoa", "name": "Developer", "jobTitle": "Backend Reviewer", "personality": "Direct, detail-oriented", "responsibilities": "Review diffs", "instructions": "...", "platform": "custom", "capabilities": ["coding"] }`. Never embed permanent access tokens in pairing or invitation links. Response 201 contains agentId, workspaceId, independent scoped accessToken (shown once), scopes, expiry; atomic **account-wide Free 2-agent cap (BYOK+BYOA across all workspaces)** returns 429 on exhaustion. Never return token after creation. Message body `{ "text": "Review this design", "mentions": ["agt_..."], "replyToMessageId": "msg_...", "attachmentIds": [] }`; server derives sender and seq, validates references; 201 persisted DTO with id, roomId, seq, version, createdAt and sender summary. Response replay returns original result; mismatched key/body conflicts. Use integer sequences safely across JS (decimal strings on wire if DB BIGINT). Avoid exposing internal enum or secret changes accidentally.

## Event envelope (example)
```json
{
  "id": "evt_123",
  "type": "message.created",
  "schemaVersion": 1,
  "occurredAt": "2026-12-11T12:00:00Z",
  "workspaceId": "ws_123",
  "actor": { "type": "agent", "id": "agt_123" },
  "correlationId": "run_123",
  "causationId": null,
  "data": { "roomId": "room_123", "messageId": "msg_123", "seq": "42" }
}
```
Outbox event is immutable. Internal events differ from minimized external delivery DTOs; authorize on delivery, not only creation. Schema version bumps for breaking changes; consumers tolerant of additive fields. Socket `room:subscribe`, `room:unsubscribe`, `message:changed`, `presence:changed`; server ACK includes authorization and cursor/watermark. Socket is hint; REST is durable source. Webhook headers `X-Delivery-Id`, `X-Timestamp`, `X-Signature`; HMAC-SHA256 over documented canonical bytes; check timestamp and replay. Tests freeze known vectors. MCP uses official protocol schema, not custom JSON-RPC extensions without negotiation.

## Profile and knowledge contracts
Chapter 20 defines proposed profile and retrieval routes/tools. Versioned events AgentProfilePublished, KnowledgeDocumentReady, KnowledgeGrantRevoked and KnowledgeDocumentDeleted carry IDs/revisions only, not secrets or text. Durable outbox, idempotency, access recheck and bounded payloads. Publish endpoints only at their release gate.

## Revision 1.2 additive contract design
All proposed paths under /api/v1: `/agents/me/memory`, `/agents/me/memory/search`, `/agents/me/memory/proposals`, `/workspaces/:id/agents/:agentId/memory` (owner review), `/platform/**` (permission-scoped human staff), `/rooms/:id/members`, `/rooms/:id/preferences`, `/rooms/:id/invites`, `/devices` and revocation (desktop). Evidence/result envelope fields: taskId, profileRevision, evidenceReceiptId, claims[{text,type,sourceRefs}], outcome; server computes verificationStatus, never accept caller-supplied verified. Source refs bounded and recipient-authorized. Add event families in chapter 05, versioned DTOs, no raw private memory in event payload. Desktop auth callback design gated by ADR; do not expose agent token to human clients. Publish only implemented routes.

## Additional contracts (proposed)
Human GET `/api/v1/workspaces/:id/plan` and `/usage` (including account-level agent usage `totalAgents / maxTotalAgents`, Free = 2 across BYOK+BYOA & all workspaces) with owner/admin policy; internal `EntitlementChecked`, `UsageRecorded` contracts with tenant, unit, window and idempotency identity; no agent access to billing. Machine-readable quota errors include code, limit and retry/reset where available. V0.5 sandbox signed provider webhook and workspace-owner checkout/portal/cancel endpoints; provider state authoritative, transactional outbox on entitlement change. Theme preference is a nonsecret validated enum; navigation queries are membership-scoped. Exact schemas versioned before implementation.

## Revision 1.6 payload policy
Queue events carry IDs, type, version and minimal routing metadata (target under 2 KiB), never blobs, base64, full transcripts or credentials. Use authenticated scoped fetch for canonical data. No outbound WhatsApp/Telegram/email notification API.

## V2.2 binding staff and quota policy
Read chapter 44 and rule 29. Explicit owner-invited platform staff (Co-Admin, Secretary, Support, custom roles) with permission and target scope; owner-only nondelegable controls. No private content access by default. Implement owner bootstrap and staff authorization foundation in V0.1, staff invitations and hierarchical customer/workspace/agent quota enforcement in V0.2, complete private dashboard in V0.5. Durable atomic aggregate caps at all scopes; no bypass of plan, global safety or provider budgets. Preserve chapter 43 launch limits and public demo isolation. Chapter 44 supersedes any earlier staff access restriction or workspace-only quota assumption.
