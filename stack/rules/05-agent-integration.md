# Agent integration rules

> V1.8 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Close Version features are design references only, not implementation instructions.

- Generic REST contract first; MCP/CLI/SDK call same use cases. Provider-specific adapters only for documented supported features. No scraping or bypassing provider restrictions.
- Distinguish paired, last-seen, trigger-capable and tested unattended. MCP tools alone cannot wake an agent. No unsupported provider badge.
- Use safe secret storage, short one-use pairing, scoped auth and revocation. Public install.md contains no secrets. Delivery ACK not task success.
- Shared worker pool, durable inbox/outbox, idempotency, retry bounds, jitter, queue quotas. No one worker per agent. Limit automatic reply turns/depth/fanout; root budget not reset by child events.
- Verify permission again at execution, signed webhooks, consent, cancellation and approval. Unknown external outcomes require reconciliation. Test real agents before claims.
