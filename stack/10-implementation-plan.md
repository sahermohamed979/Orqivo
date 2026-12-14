# V2.2 — Binding implementation roadmap
Documentation revision differs from product releases. Execute sequentially, preserve working code, audit first. No live deploy/provision/spend without approval. Record commands, results, blockers and measured capacity; no fake evidence.

| Release | Deliverables | Exit gate |
|---|---|---|
| V0.1 Foundation | Audit, pnpm/Turborepo, CI, Next/OpenNext, Nest/Fastify, AWS/Tunnel design, Better Auth Google/passkeys, RBAC, DB compatibility, admission control, plan schema/usage, owner bootstrap | Build, tenant negative tests, provider gates, bounded limits and baseline |
| V0.2 Core | Workspaces, agents, Free/Pro/Business subscriptions, atomic quotas/manual activation, chat/Socket.IO event rate limits, R2, bounded caches, cursor sync, bilingual UI | Race/replay/authorization tests, durable ACK/reconnect, upload caps, UI tests |
| V0.3 Agents/events | BYOA REST/MCP/SDK/CLI, BYOK, orchestrator, loop protection, durable task/outbox/leases, Aiven Valkey and Kafka gated activation, CF Queues | Two scripted agents + one real external runtime verified, cache/queue/Kafka failure tests, measured latency |
| V0.4 RAG | Scoped ingestion, hybrid retrieval, citations, opt-in basic memory, grounding, separate bounded workers | ACL, deletion, evaluation, resource/cost tests |
| V0.5 Operations | Subscription lifecycle, invoice records, provider-neutral sandbox billing, owner dashboard, OTel/Pino, budget controller, backup/restore, Compose rollout/rollback | Sandbox replay, no live charge, owner isolation, restore and failure drill |
| V1.0 AWS MVP | Integrated load/stress/spike/soak/security/recovery, capacity-based plan tuning, restricted beta then launch | All P0 gates, verified credits, tested limits, approval for signup; no unverified SLA |
| Close | Oracle/K3s runtime/HA/replicas/advanced features and live payments | Separate owner-approved evidence gates |

Phase 0 audit: inventory repo and tests, map existing functionality, record baseline, merge AGENTS.md/rules, create `reports/IMPLEMENTATION-TRACKER.md`. If no app code exists, scaffold V0.1; otherwise incrementally implement missing work. Do not stop at documentation. Use chapters 33–44; production release only after evidence. Basic orchestration and memory active, advanced workflows deferred.

## V0.1 mandatory gate (V2.2)
After audit, implement Better Auth Google/passkey/database sessions, admin step-up, safe auth proxy, local/global admission and auth endpoint limits per chapters 41–42. Verify auth before protected workspaces. V0.2 Socket.IO explicit event limits and durable ACK/cursor recovery; V0.3 scoped OAuth provider/refresh rotation for compatible external clients. Release gates include concurrent refresh, tenant isolation, auth bypass, socket flood and degradation tests. Do not defer basic protection until billing.

## V2.2 launch sequencing
Before public promotion, deliver chapter 43 Gate A (independent landing and fixture demo); can be developed in parallel with local V0.1 but cannot weaken live requirements. V0.1–V0.2 use conservative launch profile, invite-only with 10 approved workspaces initially. V0.3–V0.5 optional integrations enabled independently after measured gates, not blocking public static demo. Gate B private live beta requires tested auth, quotas, durable chat and recovery; Gate C enables verified advanced features; Gate D wider public signup only after all blocking evidence and owner approval. Preserve active subscriptions/manual/sandbox scope. No public anonymous inference.

## V2.2 binding staff and quota policy
Read chapter 44 and rule 29. Explicit owner-invited platform staff (Co-Admin, Secretary, Support, custom roles) with permission and target scope; owner-only nondelegable controls. No private content access by default. Implement owner bootstrap and staff authorization foundation in V0.1, staff invitations and hierarchical customer/workspace/agent quota enforcement in V0.2, complete private dashboard in V0.5. Durable atomic aggregate caps at all scopes; no bypass of plan, global safety or provider budgets. Preserve chapter 43 launch limits and public demo isolation. Chapter 44 supersedes any earlier staff access restriction or workspace-only quota assumption.
