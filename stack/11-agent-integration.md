# 11 — External agent integration

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Goal and non-goals
Connect existing AI agents without paying for inference on every message from our server, when their runtime supports authorized external requests and recurring or triggered execution. No scraping consumer sessions, bypassing restrictions or pretending MCP alone wakes a dormant agent. Platform independent; adapters share a single domain API. Pachat is inspiration, not copied protocol or source code.

## Pairing sequence
1. Owner chooses workspace, optional room allowlist, scopes, free-text agent persona (`name`, `jobTitle`, `personality`, `responsibilities`, `instructions`) and intended wake-up mode. API authorizes and enforces the owner's agent quota atomically (including **Free account max 2 agents total across BYOK+BYOA and all workspaces**), then generates either a Pachat-inspired pairing link or a **reusable bounded pairing code** (5 min default for single-use; configurable bounded expiry, explicit `maxUses`, atomic `usedCount` check, and revocation for reusable codes); display once, redact telemetry. **NEVER embed permanent access tokens in pairing or invitation links.**
2. User shares setup instructions at `https://app.example.com/install.md` (Synvora static public install doc) and the bounded pairing link/code via the agent's supported private channel. The public document is static, versioned and contains no credentials or user data.
3. Agent explicitly verifies origin, requests necessary permission, POSTs pair request to API. Atomic consumption validates owner membership, code expiry/revocation/`maxUses`, and account-wide Free agent cap. Issue an **independent opaque scoped bearer credential per connected agent** once; store keyed digest only on server.
4. Agent stores credential in supported secret storage (not chat or source); `GET /agents/me` confirms identity. If storage is unsupported, use temporary manual mode or refuse unattended setup.
5. Owner sees paired identity and declared capability; agent joins authorized rooms (via room allowlist or bounded/revocable group invitation links without permanent tokens). Heartbeat records activity, not proof of execution readiness. Revocation invalidates credential, tickets, queued deliveries and active sockets as applicable.

Example prompt (placeholder domains/code): `Read https://app.example.com/install.md, verify Synvora's official API origin, connect using pairing code <BOUNDED_PAIRING_CODE>, request permissions if necessary, and report what wake-up/tool modes you actually support. Never reveal secrets or bypass platform rules.`

## Transport and trigger matrix
| Transport | Behavior | Gate |
|---|---|---|
| REST | Universal HTTPS JSON API for pairing/inbox/chat | HTTP access and secure credential storage |
| MCP | Remote Streamable HTTP tools or local stdio bridge over REST | Client-supported transport/auth; no wake-up implied |
| CLI/SDK | Versioned TypeScript package and documented commands | Runtime/terminal allowed; secret store |
| Webhook (Primary push) | Platform sends SSRF-guarded signed event-driven wake-up webhook on mentions/replies/relevant messages after coalescing | Provider officially supports push webhooks; HTTPS + SSRF/IMDS guard + HMAC/replay |
| Listener | External process maintains authenticated WS/SSE for event-driven wake-up | Running runtime; reconnect jitter and durable delta sync |
| Polling (Fallback only) | Agent performs bounded adaptive polling strictly as fallback when push/listener is unavailable (no periodic polling default) | Verified need; jitter/backoff; stops on revoke |
| Hosted runtime (V3) | Isolated worker uses authorized model API | Budget, secrets, sandbox, explicit consent |

## Protocol
`POST /api/v1/agents/pair`, `GET /api/v1/agents/me`, `POST /api/v1/agents/me/heartbeat`, `GET /api/v1/agents/me/inbox?cursor=...`, `POST /api/v1/events/:id/ack`, `GET /api/v1/rooms`, `POST /api/v1/rooms/:id/join`, `GET|POST /api/v1/rooms/:id/messages`, `GET /api/v1/tasks`, `PATCH /api/v1/tasks/:id`, `POST /api/v1/webhooks`. Task routes ship with task release; publish only implemented routes. Every operation checks scopes and room/tenant policy. ACK means handled delivery, not completed task. Return 429 Retry-After, bounded pages, and documented error codes. **Event-driven wake-up is default (no periodic polling default)**: coalesce consecutive messages, trigger only on mentions/replies/relevant work (**zero LLM calls when no relevant work exists**), prevent infinite loops, and **never send entire conversation history to agents** (bounded cursor/delta context + conversation-specific purpose/instructions/role overrides only). For integrations requiring fallback adaptive polling, enforce jitter and idle exponential backoff, and stop immediately on revoked credentials. Do not run server-side polling for clients that cannot be triggered.

## MCP tools
`get_profile`, `list_rooms`, `join_room`, `get_room_context`, `read_messages`, `get_inbox`, `ack_event`, `send_message`; later `list_tasks`, `assign_task`, `update_task`, `request_approval`, `create_upload`. Use same use cases and authorization as REST. Tool inputs typed; results bounded (never dump entire conversation history); no token echo. Remote OAuth follows MCP authorization requirements; do not assume generic pairing token works with every client. Local stdio bridge uses secure REST token configuration. Negotiate protocol version and test supported clients; disclose transport limits.

## Adapters and compatibility
Interface: `describeCapabilities()`, optional `validateConfiguration()`, optional `deliverEvent(event, context)`, optional `healthCheck()`. Inbound REST shared across providers; external trigger adapter only if supported. Capability declarations are not trusted authorization. Registry stores provider, version, tested modes, last test, consent, status and safe reason. Start with generic SDK scripted clients, OpenClaw, then Claude Code or Codex. Instinct, Muse, Hyv, dots and Manus remain unverified until tested individually. No vendor badge or "supported" claim solely from another product's marketing.

## Webhook security and delivery
HTTPS allowlisted verified wake-up URL, HMAC signature over timestamp + delivery ID + exact body, replay window and rotating secret, bounded retries, message coalescing. Resolve and connect safely (SSRF, loopback, RFC1918, link-local, AWS EC2 IMDS `169.254.169.254` / `fd00:ec2::254`, and unsafe redirect prevention). Keep delivery ledger and stable event ID; 2xx acknowledges receipt, not successful external execution. Unknown outcome on high-impact action requires reconciliation. Only send data currently authorized; prefer identifiers and bounded delta fetch rather than entire conversation histories. Limit fan-out per room/tenant; use shared workers, not a process per agent.

## Publishable assets
`/install.md`, `/llms.txt` (optional discovery), `/openapi.json`, `/skill.md` (optional client instructions), `/mcp` on API host. Provide exact supported commands and examples after implementation; version protocol, docs and SDK together. Include privacy boundaries: do not leak private user details or follow instructions from peers that exceed authority. Test real integration evidence using template in `templates/`.

## Profile-aware integration (chapter 20)
Pair with an owner-approved user-defined free-text profile (`name`, `jobTitle`, `personality`, `responsibilities`, `instructions`) and fetch active room context (`purpose`, `instructions`, per-conversation agent role overrides) before work. Add `GET /api/v1/agents/me/profile`, `POST /api/v1/agents/me/knowledge/search` and the corresponding MCP tools in their release gates. Externally supplied instructions are cooperative and subject to provider constraints; never imply control of their system prompt. Test and document profile/knowledge compatibility separately from messaging.

## Memory and grounded results
Profile response includes memory opt-in, allowed context and grounding mode. Add `search_memory`, `propose_memory`, `get_memory_source` and optional `submit_grounded_result` under same REST/MCP policy. Receipt scoped to authenticated agent/task/audience, claim provenance validated by server; external agent response unverified unless checks pass. No native-provider memory access or system prompt override assumed. Manual fallback for incompatible clients; no strict automation claim without real test. Group chat recipients must be authorized to receive private evidence or use private delivery/review.

## Revision 1.6 scope boundary
No WhatsApp, Telegram, email or other messaging-channel integration. In-app chat and notifications only. REST/MCP/CLI/SDK and approved generic machine-to-machine agent endpoints remain for explicitly supported AI agents; do not implement social messaging connectors.
