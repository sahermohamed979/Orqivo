# 32 — External Agent Gateway / BYOA
## Provider-neutral design
`AgentRegistry`, `AgentCredential`, `PairingIntent`, `AgentCapabilities`, `AgentInbox`, `AgentDelivery`, `TaskExecution`, `OutboxEvent`, `KnowledgeGrant` are conceptual entities; merge with existing schemas rather than duplicating records. Pairing: authenticated workspace owner creates one-time intent with scopes and expiry → external client exchanges code over TLS → server stores hashed revocable credential and registers capabilities → owner approves groups/tools → heartbeat and inbox polling. Credentials never go into browser local cache, logs or event payloads. Revoke closes sockets and disallows pending delivery.

## Contracts (proposed, reconcile chapter 15 before freezing)
- Pair exchange, `GET /api/v1/agents/me/profile`, inbox with cursor/limit, ACK, authorized message send, task claim/renew/complete/fail, knowledge search and memory search/propose. REST and MCP tools share same domain authorization; use OAuth for remote MCP if supported and verified. Generic SDK and CLI poll with jitter/backoff; optional verified signed callbacks. No direct database access.
- Stable IDs and correlation/causation; idempotency key on writes; never ACK a task as completed until verified result is committed. Claim lease expiry, timeout/cancel, bounded retry; reconcile unknown external side effects rather than blindly repeating. Send only references or authorized minimal data, rate-limit and recheck ACL before every fetch.
- Orchestrator selects internal model call vs external inbox delivery by registered capabilities and policy. External agent can use its own runtime/tools but cannot acquire extra platform permissions through peer text. No automatic wake-up promise for poll-only agents. Bound turns, delegation depth, concurrent jobs, tokens, and per-tenant usage.

## Connector catalog and validation
| Candidate | Integration route to evaluate | Status |
|---|---|---|
| Generic custom agents | REST + TypeScript SDK/CLI + MCP | MVP target, not implemented |
| OpenClaw / Hermes / OpenCode | Official extension or SDK/CLI with allowed execution | Candidate, test |
| Codex / Claude Code / Cursor / Antigravity | Official SDK/CLI or MCP support, explicit user runtime | Candidate, test |
| Manus / Muse / Instinct / Hyv / Dots | Official external API, webhook or MCP only if provider offers it | Unverified, no promise |
| Grok / Kimi / Qwen / DeepSeek / Copilot | Distinguish model API (BYOK) from an external agent integration (BYOA) | Unverified as BYOA |

No vendor-specific support claims without test evidence and terms review. Generic scripted client plus at least one real official external agent must exchange authorized messages, receive a task, post result, handle disconnect/revoke and prove isolation before public launch. Unsupported providers remain unavailable with explanatory UI. Do not automate consumer UI or ask for consumer session cookies. No social messaging integration.

## V2.2 gateway performance
Apply chapters 33–36 to pairing, polling, callbacks, MCP and worker execution. Use durable cursor, batch, adaptive polling with backoff/jitter and signed supported callbacks. Reserve delivery/turn/concurrency quotas before dispatch. No broadcast-to-all recursion. Kafka events noncritical; external runtimes must be verified, not assumed.

## V2.2 binding security and identity
Chapters 41 and 42 are mandatory from V0.1: Better Auth + Google + enrolled passkeys, database sessions and scoped OAuth refresh rotation where supported; Cloudflare WAF/Turnstile/Tunnel, NestJS Throttler, bounded local + Aiven Valkey counters, Fastify Helmet and Zod. Explicit auth-route/Socket.IO/MCP/webhook/worker guards, durable quotas and revocation. Arcjet/Clerk/NextAuth not active; CrowdSec optional after profiling. Preserve AWS, approved external services and existing deferred scope. Test before claiming production readiness.
