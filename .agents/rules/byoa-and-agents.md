---
trigger: model_decision
description: "Apply when designing or implementing BYOA, external agent gateway, pairing, MCP/CLI/SDK, or task orchestration"
---

# External Agent Gateway (BYOA) & Orchestration

Canonical sources: `stack/32-external-agent-gateway-byoa.md`, `stack/rules/05-agent-integration.md`, `19-version-and-byoa.md`.

- **Generic protocols first**: REST contract is primary; MCP, CLI, and SDK call the same domain use cases with identical authorization. No direct DB access from MCP/CLI/SDK.
- **Pairing & credentials**: Owner-approved one-time pairing intent (short expiry, scoped) exchanged over TLS for a hashed revocable credential. Revoking immediately closes sockets and blocks pending delivery. `install.md` contains no secrets.
- **Honest capability states**: Distinguish paired, last-seen, trigger-capable, and tested-unattended. MCP tools alone cannot wake an agent; never show unsupported provider badges or claim universal integration.
- **Reliability & bounds**: Shared worker pool (never one worker per agent), durable inbox/outbox, idempotent writes, lease expiry, jittered backoff, and bounded retries. **Delivery ACK ≠ task success.** Reconcile unknown external side effects rather than blindly retrying. Bound automatic reply turns, delegation depth, fan-out, and root budgets (never reset by child events).
- **No social connectors**: No WhatsApp, Telegram, or email messaging bridges; authorized agent protocols only.
