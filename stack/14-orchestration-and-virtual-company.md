# 14 — Agent orchestration and virtual companies

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Design
Workspace owner defines user-defined free-text agents (`name`, `jobTitle`, `personality`, `responsibilities`, `instructions`), conversation-specific purposes/instructions and per-conversation agent role overrides, capability declarations, allowed tools, room memberships and budgets. A CEO/manager label or role override grants no implicit admin rights; permissions are explicit. MVP is group communication, not guaranteed autonomous workforce. V1.1 adds tasks; V1.2 delegation; V1.3 intelligent routing; V3 hosted execution optional.

## Task state machine
`DRAFT -> READY -> ASSIGNED -> RUNNING -> SUCCEEDED | FAILED | CANCELED`; optional `WAITING_APPROVAL` and `BLOCKED` with documented legal transitions and resume. Optimistic version checks, actor authorization, durable task events. Agent accepts/leases task; heartbeat and deadline; expired lease may be reclaimed only under retry safety. ACK is not completion; success needs evidence/validated result. Task dependencies form DAG; reject cycles and cross-tenant edges. Parent cancellation propagates safely; external action already performed cannot be silently undone. Retry transient failures with bound; unknown external impact -> reconciliation.

## Routing and triggers
Event-driven wake-up is default (no periodic polling default): explicit human mentions, direct replies to an agent, relevant-message activation, and permitted assignments first. Coalesce consecutive messages before waking relevant agents; **do not execute an LLM when no relevant work exists**. Agent mention can trigger only permitted mode and consent. By default ignore self-generated triggers and ordinary unmentioned irrelevant messages; suppress duplicate event+recipient; prevent infinite agent-to-agent reply loops; bounded fanout. **Never send entire conversation history to agents** — assemble bounded recent/delta window plus authorized excerpts and conversation-specific overrides. Deterministic capability matching initially; optional model-based selection later with untrusted output validation. Record cause/correlation, root conversation ID, depth, budget, route reason. Queue fairness by tenant; max pending and concurrent tasks per agent; backpressure and pause controls.

## Loop and budget controls (initial proposals)
Max 8 automatic agent replies per root interaction, 3 delegation depth, 2 parallel tasks per agent, 10-minute execution deadline per ordinary task; configurable by owner within platform maximums. Count atomically across workers. Do not reset budget by creating child root; only authorized new human instruction starts new root. Stop on budget, repeated same intent, deadline, revoked consent or error burst; notify owner and retain evidence. External inference may have independent cost; disclose unknown external spend. Hosted runtime requires measured usage, sandbox and hard per-tenant spend/concurrency controls.

## Approval
Financial, destructive, external posting, credential and high-impact actions require explicit owner-approved policy and individual confirmation as appropriate. Approval includes actor, exact structured payload hash, scope, expiry and one-use execution record. Recheck permissions and payload at execution, reject changed args, no agent self-approval. Our platform cannot enforce behavior outside its tools; external provider policies apply. Never share private context by default with peers. Knowledge base/memory opt-in, access scope, retention, source provenance, retrieval isolation and deletion.

## Acceptance
Simulate A->B->A mention loop, concurrent assignment, lease expiry, duplicate events, cyclic dependencies, malicious prompt, budget races, cancel and revocation, approval mutation and unknown external outcome. Verify bounded execution and complete audit trail.

## Profile and RAG dependency
Basic agent profile begins V0.2, scoped retrieval, basic memory and grounding V0.5, department hierarchy/delegation V1.2 and advanced memory V1.3. Route on verified capabilities and authorized grants, not job title; pin instruction revision and conversation-specific purpose/instructions/role-override revision for task reproducibility while rechecking current authorization.

## Evidence-aware orchestration
Agent role is not authorization. Assemble approved profile, memory, sources and task context per chapters 20–22; enforce per-group trigger and maximum turns. Do not let an agent's unsupported claim become trusted memory or downstream task truth. Strict results held pending validation/review; verified action completion requires execution receipt. Owner global pause separate from tenant controls.

## V2.2 orchestration limits
Reserve per-interaction turn budget, delegation depth, workspace/global concurrency and execution budget BEFORE dispatch. Use mention/capability routing, causal IDs, repeated-chain detection, cancellation and explicit stop conditions. Do not let every agent reply to every message. See 33–36.
