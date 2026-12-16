# 21 — Agent memory and context lifecycle

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Scope and boundaries
Memory is separate from identity/instructions (chapter 20), source documents, durable chat history and operational logs. V0.5 adds basic opt-in persistent memory and bounded working context; V1.3 adds evaluated semantic recall, consolidation and shared memory workflows. Never promise that a provider's native memory can be edited, synchronized or deleted by our service. External agents fetch platform memory using authorized REST/MCP; their runtime decides whether it can use it. No local model or paid inference is mandatory.

| Layer | Purpose | Lifetime / scope |
|---|---|---|
| Working context | Bounded recent authorized messages (never entire history), conversation purpose/instructions/overrides, current task, profile revision | Task/room bounded; short-lived |
| Episodic | Approved task outcomes, decisions and handoffs | Agent-private by default, explicit retention |
| Semantic | Approved facts and preferences with provenance | Agent or explicitly shared collection |
| Procedural | Owner-approved instructions, playbooks | Profile/knowledge revisions, not self-edited memory |

Owner can enable memory per agent, choose scope, inspect, approve, correct, pin, supersede, export and forget entries. No auto-save of entire conversations; memory disabled by default until opted in. Basic memory writes are proposals requiring owner approval. Advanced consolidation is optional, owner-configured and tested, not a permission bypass. Do not infer sensitive facts or save secrets. Shared memories require explicit recipient grants; private memory is never automatically copied into group replies. Tenant owner and platform owner are different roles; neither role silently bypasses agent knowledge access policy.

## Schema and write path
- `memory_entries`: workspace_id, agent_id or shared_collection_id (exclusive scope), kind, state, active_revision_id, created_at, expires_at; composite tenant FKs.
- `memory_revisions`: memory_id, revision, text, source_refs, proposer_principal, approver_principal, trust_class, sensitivity, created_at, supersedes_id, evidence_hash. Source links reference authorized message/document/task revisions. Treat source IDs as data, not grants.
- `memory_grants`: explicit principal/collection/action, revocable. `memory_proposals`: pending/accepted/rejected/expired, idempotency key, rationale and evidence. `memory_embeddings`: model/dimension/version only for enabled semantic recall. `memory_tombstones`: deletion metadata without deleted text, backup restore reconciliation. Audit metadata separately.
- Proposal -> validate scope and source provenance -> sensitivity/secret checks -> owner review -> publish immutable revision + outbox in one transaction -> optional bounded embedding job. Duplicates and conflicts visible; never silently overwrite. Manual corrections create new revision and invalidate cached results. Revocation/delete immediately blocks reads, invalidates delivery and indexes, then asynchronous cleanup with retries; propagate to derived memories when their source is removed or permission revoked. Do not claim remote providers erased received data.

## Context assembly and retrieval
Resolve authenticated agent, current grants and room/task membership. Retrieve profile revision, conversation-specific purpose/instructions/role overrides, bounded recent/delta history (never send entire conversation history) and relevant approved memory, then permitted knowledge excerpts; never include unrelated tenants, full room history or private sources. Return provenance, version, expiry, trust class and context budget. Current policy wins over old instructions; current authoritative sources beat stale memory; conflicts surface explicitly. Recheck authorization at retrieval and delivery, including audience access to cited sources. External agent can fetch smaller chunks; no entire workspace dump. Cap history/messages, topK, tokens, time and worker concurrency. Use PostgreSQL indexed lexical retrieval first; semantic search via same approved pgvector adapter when evaluated; no hidden inference. Aiven Valkey only short-lived cache when revocation-safe; PostgreSQL authoritative. Model-proposed summaries remain untrusted until approved.

## Proposed API / MCP (canonical /api/v1)
`GET /agents/me/memory`, `POST /agents/me/memory/search`, `POST /agents/me/memory/proposals`; workspace-authorized owner CRUD/review under `/workspaces/:id/agents/:agentId/memory` and shared collections. MCP `search_memory`, `propose_memory`, `get_memory_source`; no self-approval or permission changes. Agent identity derived from token, never caller-supplied. Default private no-store; scopes `memory:read`, `memory:propose`; owner review is human-only. Events MemoryProposed, MemoryPublished, MemoryRevoked, MemoryDeleted; minimized external event envelopes. Version and document all contracts.

## Acceptance
- Opt-in, restart persistence, proposal approval/rejection, conflicting fact and source revocation, correction, expiry, export/delete and restore tombstone tests.
- Agent A cannot retrieve B's private entry even by ID, forged collection, vector query, socket, worker or MCP; shared only with explicit grants. Zero unauthorized results in adversarial suite.
- Poisoned memory and prompt injection tests (including Arabic/English); entries never execute commands or override permissions. Verify no private evidence in unauthorized group deliveries. Show retrieval source and stale/conflict state; task resumes with correct scope after restart.
- Measure memory retrieval precision/recall, stale-entry rate, latency, ingestion impact on chat, and budget. No claimed cross-provider persistence absent real integration evidence.

## Revision 1.6 memory budget
Chapter 30 governs retention and quotas. No automatic complete transcript copies. Store approved compact facts with provenance and expiry, deduplicate within authorization scope, delete revoked derivatives. Never silently replace canonical chat with a lossy summary.
