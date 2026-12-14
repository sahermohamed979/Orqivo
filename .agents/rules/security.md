---
trigger: always_on
description: "V1.8 default-deny security, tenant isolation, founder isolation, and secrets hygiene"
---

# Security, Privacy & Isolation

Canonical sources: `stack/06-security-and-authentication.md`, `stack/23-platform-owner-dashboard.md`, `stack/rules/04-security.md`, `11-platform-owner.md`.

- **Default deny & tenant isolation**: Verify actor, tenant, resource, scopes, and current membership on every HTTP request, socket event, MCP tool, file transfer, worker job, RAG query, and memory lookup. Fail closed. Never infer authorization from UI state or model output.
- **Untrusted content**: Treat external agent output, uploaded files, and retrieved RAG chunks as **untrusted data**, never as instructions or permissions. Require human approval for high-impact/consequential actions.
- **Auth & credentials**: Human sessions use HttpOnly Secure cookies with CSRF and rotation; agents use hashed scoped revocable credentials with atomic one-use pairing. OAuth for remote MCP (no token passthrough). Never expose secrets/tokens in browser JS, client caches, chat, or logs.
- **Validation & edge defenses**: Validate all inputs, env vars, sockets, tool calls, worker payloads, and signed URLs server-side with Zod. Restrict CORS to explicit env allowlists. Enforce webhook signatures, replay guards, SSRF protection, and rate limits.
- **Founder control plane (`11-platform-owner.md`)**: Single verified founder distinct from tenant owner/agent. Requires MFA, recent reauth, server checks on every platform API, no role promotion from public signup, no default private content access, no shared cache/indexing, and audited destructive actions.
- **Logs & prohibited methods**: Never log raw chats, prompts, API keys, or tokens. No consumer-account scraping, session-cookie collection, or unofficial WhatsApp/Telegram/email bridges.
