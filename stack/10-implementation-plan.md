# V1.9 — Binding implementation roadmap
Documentation revision differs from product releases. Execute sequentially, preserve working code, audit first. No live deploy/provision/spend without approval. Record commands, results, blockers and measured capacity; no fake evidence.

| Release | Deliverables | Exit gate |
|---|---|---|
| V0.1 Foundation | Audit, pnpm/Turborepo, CI, Next/OpenNext, Nest/Fastify, AWS/Tunnel design, RBAC, DB compatibility, admission control, plan schema/usage, owner bootstrap | Build, tenant negative tests, provider gates, bounded limits and baseline |
| V0.2 Core | Workspaces, agents, Free/Pro/Business subscriptions, atomic quotas/manual activation, chat/Socket.IO, R2, bounded caches, cursor sync, bilingual UI | Race/replay/authorization tests, durable ACK/reconnect, upload caps, UI tests |
| V0.3 Agents/events | BYOA REST/MCP/SDK/CLI, BYOK, orchestrator, loop protection, durable task/outbox/leases, Aiven Valkey and Kafka gated activation, CF Queues | Two scripted agents + one real external runtime verified, cache/queue/Kafka failure tests, measured latency |
| V0.4 RAG | Scoped ingestion, hybrid retrieval, citations, opt-in basic memory, grounding, separate bounded workers | ACL, deletion, evaluation, resource/cost tests |
| V0.5 Operations | Subscription lifecycle, invoice records, provider-neutral sandbox billing, owner dashboard, OTel/Pino, budget controller, backup/restore, Compose rollout/rollback | Sandbox replay, no live charge, owner isolation, restore and failure drill |
| V1.0 AWS MVP | Integrated load/stress/spike/soak/security/recovery, capacity-based plan tuning, restricted beta then launch | All P0 gates, verified credits, tested limits, approval for signup; no unverified SLA |
| Close | Oracle/K3s runtime/HA/replicas/advanced features and live payments | Separate owner-approved evidence gates |

Phase 0 audit: inventory repo and tests, map existing functionality, record baseline, merge AGENTS.md/rules, create `reports/IMPLEMENTATION-TRACKER.md`. If no app code exists, scaffold V0.1; otherwise incrementally implement missing work. Do not stop at documentation. Use chapters 33–40; production release only after evidence. Basic orchestration and memory active, advanced workflows deferred.
