# 37 — Synvora Capacity, Security and Chaos Test Gates
Use an external generator in authorized isolated staging or locally. Use k6 OSS for HTTP and a Socket.IO-compatible client for realtime. Mock AI and paid integrations. Enforce provider budgets and preserve chapter 43 limits. Ramp gradually from low traffic. A 25 RPS baseline and a 50 RPS step are diagnostic measurements.

## Launch acceptance · pending

1. **Sustained workload.** Maintain at least 100 distinct authenticated active human users concurrently for a full 30 minutes after warm-up. Distribute them across tenants and workspaces. Exercise ordinary reads, writes, chat, realtime reconnects and event-driven BYOA/BYOK orchestration with realistic pauses. Record the action mix and active counts over time. Exclude guests, idle connections, agent sessions and simulated portfolio visitors from the user count.
2. **Independent spike.** Release 100 authenticated requests simultaneously from a barrier in a separate run. Preserve 50 RPS, 25 HTTP in flight and the other chapter 43 ceilings. Measure accepted requests, deliberate 429/503 responses with Retry-After, pending work and recovery. Ensure admission permits and pool slots return to baseline. A rejected request cannot count as successful work.
3. **Correctness and service levels.** Require ordinary accepted API p95 **< 500 ms**, unexpected errors **< 1%**, zero data loss and zero tenant isolation violations. Compare acknowledged writes with durable state after recovery. Verify guests cannot access the real application and race Free registrations across workspaces to enforce at most two agents per tenant across BYOA and BYOK combined.
4. **Growth target.** Evaluate 250 active concurrent users only after the minimum passes. A user count is independent of simultaneous requests, socket count and database QPS. Share the 100-socket budget across humans and agents. Record any shortfall and fail the relevant scenario if the workload cannot be sustained within limits. Do not raise caps automatically.

Record dataset, revision, hardware, region, duration, offered and accepted throughput, deliberate rejections, unexpected failures, latency by class, CPU credits, memory, pool waits and provider consumption. Report rejected traffic separately so high rejection rates cannot mask a missed workload. Include a longer soak when budget allows.

## Mandatory future load & chaos test matrix
1. **Concurrent users & connected agents (HTTP + WS)**: mixed REST, Socket.IO, MCP, and event-driven BYOA wake-up traffic.
2. **External agent reconnect storms**: simultaneous WS/SSE/callback reconnect bursts validating jitter, backoff, connection tickets, and bounded admission.
3. **Chat message bursts**: rapid consecutive room messages verifying **message coalescing**, bounded context delivery (no full history), and **zero LLM execution when no relevant work exists**.
4. **Database pool saturation**: exhausting the 5-connection combined pool budget to verify bounded acquire timeouts, `503` backpressure, and zero leaked connections.
5. **Queue backlog & recovery**: hitting the 100-pending-job ceiling to verify admission rejection, durable DB outbox safety, and gradual non-burst recovery.
6. **AI provider outages**: BYOK/external provider timeouts and 5xx bursts verifying circuit breakers, durable chat availability, and zero EC2 memory/worker leaks.
7. **Tenant fairness & atomic Free agent race**: noisy-neighbor throttling across workspaces plus concurrent BYOK+BYOA registrations racing the Free account 2-agent total cap across workspaces.
8. **CPU, RAM, latency & error rates**: capture sustained host/cgroup CPU, RAM, p50/p95/p99 accepted vs rejected latency, and unexpected error rate on every run.

Targets, not results: cached backend API p95 <=100ms; ordinary API p95 <500ms; unexpected error <1%; CPU sustained <75%; RAM sustained <80%; no unbounded memory growth, no lost committed message, duplicate durable business effect, quota bypass or cross-tenant access. Distinguish end-to-end latency, provider inference, p95 accepted vs rejection latency, 429/503 intentional rejection vs defects. Stop ramp on saturation, credit/budget risk or correctness failure; max sustainable accepted throughput with headroom is capacity, not offered load.

Inject cache/Kafka/queue/DB/provider loss, process kill during commit/lease, expired queue, reordered duplicates, slow clients, revoked access, quota race, malformed payload and backup restore. Verify safe degradation, recovery time and durable reconciliation. Report actual results and unrun tests; tune plans from tested mixed workload. No public launch until gates pass and owner approves.

Reports: CODEBASE-AUDIT, IMPLEMENTATION-TRACKER, PERFORMANCE-BASELINE, CAPACITY-REPORT, LOAD-TEST-RESULTS, SECURITY-AUDIT, FAILURE-RECOVERY, RESOURCE-BUDGET, PRODUCTION-READINESS, REMAINING-BLOCKERS (all .md under reports/).

Use chapter 43 conservative launch limits for live beta; preserve existing global resource limits until representative benchmarks justify changes. Higher earlier test levels are isolated benchmarks only. Add public landing/demo origin-outage test, no live demo requests, invite-cap race, Free account cross-workspace 2-agent registration race, mixed workload with 2 worker slots and overload admission. Record measured accepted throughput and reserve headroom; do not raise live caps automatically.
