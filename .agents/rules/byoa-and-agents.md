---
trigger: model_decision
description: "Apply when designing or implementing Synvora BYOK/BYOA agents, pairing links/codes, group invites, event-driven wake-up, MCP/CLI/SDK, or orchestration"
---

# BYOK & External Agent Gateway (BYOA) & Orchestration

Canonical sources: `stack/32-external-agent-gateway-byoa.md`, `stack/11-agent-integration.md`, `stack/14-orchestration-and-virtual-company.md`, `stack/rules/05-agent-integration.md`, `19-version-and-byoa.md`.

- **Generic protocols first**: REST contract + OpenAPI is primary; MCP, CLI, and SDK call the same domain use cases with identical authorization. No direct DB access from MCP/CLI/SDK.
- **Pairing, invites & credentials**: Support Pachat-inspired pairing links, reusable bounded pairing codes (expiring, revocable, bounded `maxUses`, atomic redemption; default `5 min` for single-use codes), group invitation links (bounded/revocable), and MCP integration. Every connected agent receives an independent hashed, scoped, revocable credential; **never embed permanent access tokens in any pairing or invitation link**. Revoking immediately closes sockets and blocks pending delivery. `install.md` contains no secrets.
- **Personas, conversation overrides & quotas**: Support both internal BYOK and external BYOA agents with user-defined free-text names, job titles, personalities, responsibilities, and instructions, plus conversation-specific `purpose`, `instructions`, and per-room agent role overrides (`room_agent_configs`). Free accounts allow at most `2` agents in total across BYOK+BYOA and all owned workspaces, enforced atomically under concurrency.
- **Event-driven wake-up & bounds**: Default wake-up is event-driven (authenticated push / SSRF-guarded signed wake-up webhooks blocking loopback, RFC1918, link-local, AWS EC2 IMDS, DNS rebinding, redirects) triggered on mentions, replies, and relevant-message activation, with message coalescing, zero LLM calls when no relevant work exists, bounded adaptive polling only as fallback, and strict loop prevention (bounded reply turns, delegation depth, fan-out, and root budgets never reset by child events). Never send entire conversation history to agents. **Delivery ACK ≠ task success.**
- **Honest capability states & no social bridges**: Distinguish paired, last-seen, trigger-capable, and tested-unattended. No WhatsApp, Telegram, or email messaging bridges; authorized agent protocols only.
