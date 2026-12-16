---
trigger: model_decision
description: "Apply when designing or implementing Synvora agent personas, room overrides, RAG, pgvector retrieval, memory, or grounding controls"
---

# Agent Personas, RAG, Memory & Grounding

Canonical sources: `stack/20-agent-profiles-and-knowledge-rag.md`, `stack/21-agent-memory.md`, `stack/22-grounding-and-hallucination-controls.md`, `stack/rules/08-agent-profiles-rag-memory.md`, `09-memory.md`, `10-grounding-and-ai-reliability.md`.

- **Strict separation**: Keep free-text agent persona fields (name, job title, `personality`, responsibilities, instructions), conversation-specific `purpose`/`instructions`/role overrides (`room_agent_configs`), bounded history window, knowledge (RAG), memory, and authorization distinct. Profile/override revisions require owner authorization; never claim remote system prompt injection. Never send entire conversation history to agents.
- **Scoped RAG & external AI**: Private by default; enforce tenant, agent, document, and grant checks before every retrieval and worker job. Bounded safe parsing, streaming without unbounded buffering, explicit consent before external embedding/LLM APIs (all AI inference stays outside EC2), model/version tracking, idempotency, and deletion cascades. Start with PostgreSQL/pgvector + lexical search only after compatibility gate.
- **Opt-in memory (`09`)**: Never auto-save all chats or secrets. Proposals require owner approval with immutable revisions, provenance, expiry, and sensitivity. Recheck permissions/revocation on recall, delete derived indexes, and prevent restore resurrection. Basic approved memory ships in MVP (V0.4/V1.0); advanced memory stays deferred.
- **Grounding & reliability (`10`)**: Never claim zero hallucinations. Distinguish conversation, grounded, and strict modes. Zero-LLM no-op suppression skips LLM calls when no relevant work exists. Server validates source IDs/revisions, audience, and receipts — valid citation ID ≠ proof of entailment; self-report ≠ execution receipt. Abstain when authorized evidence is missing/conflicting; hold unsupported strict results.
