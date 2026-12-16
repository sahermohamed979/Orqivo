# 08 — Deployment, performance and scalability

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## AWS-only compute baseline (revision 1.6)
Use one AWS EC2 t4g.small (2 vCPU, 2 GiB, ARM64), Ubuntu LTS, 20 GB gp3 target and Standard CPU credits, only if eligible and confirmed in the user's Free Plan. The $100 observed starting credit is temporary; Free Plan expires at depletion or by June 13, 2027 for the observed account. Verify actual balance, expiry, region and monthly burn before launch. No upgrade, paid-only services, extra instances, NAT gateways or managed load balancer without explicit cost approval. Public IP only if needed; restrict SSH, no public app ports, use outbound Cloudflare Tunnel. Build in CI, never on the VM. No Coolify, local DB, local Redis/Valkey, local Kafka, local LLM or full monitoring stack in MVP.

Cloudflare Workers/OpenNext serves web, edge/CDN/WAF and gateway; AWS runs NestJS/Fastify + Socket.IO + MCP (one API process if compatible), one bounded Node worker/dispatcher, cloudflared. YugabyteDB Aeon Serverless Postgres, Aiven Valkey, Cloudflare Queues and private R2 Standard are external; Aiven Kafka noncritical stream after verification. Use TLS, scoped service credentials and capped pools; no public database/cache credentials or private response CDN caching. See chapter 30 for cost and storage gates.

## Resource budget (hypothesis, not benchmark)
| Component | RAM envelope |
|---|---:|
| OS + Docker | 400 MiB |
| API/realtime/MCP | 550 MiB |
| Worker/dispatcher | 350 MiB |
| cloudflared | 100 MiB |
| Headroom | 648 MiB |
Use container memory/CPU limits, process heap limits, bounded queues and concurrency; verify actual RSS and avoid swap thrashing. Initial disk cap: 20 GB gp3; no durable uploads, DB data, build cache or user files on VM. Rotate logs, prune unused images safely, monitor disk at 60/75/85%. No claim of HA from one host.

## Closed scope reference (not an active deployment)
Do not deploy to Oracle until capacity and Always Free eligibility are verified, owner explicitly approves activation, and same-image deployment plus cross-node failover/reconnect tests pass. Then add Oracle A1 as independent stateless compute, sharing external services; same tunnel replicas provide connector redundancy only, not application health-aware routing. Paid managed load balancer is a future gate. Do not move the database onto Oracle as an automatic side effect. AWS expiration may require moving compute entirely to Oracle; rehearse portable image restoration before expiry.

## Delivery pipeline
Backend pipeline (frontend pipeline in chapter 19): PR: frozen lockfile, lint/typecheck, unit/integration, build, security scan, SBOM. Main: build once, pin immutable image digest, run ARM64 smoke test, publish registry. Deploy staging, run migration rehearsal, backup DB, run migration as a single controlled job with lock, update containers and readiness check. Promote after evidence; rollback image only when schema compatible. Use expand/contract migrations across releases, not destructive down migrations as default. GitHub Actions secrets minimal, short-lived credentials where possible. Health `/health/live`, `/health/ready`; no sensitive detail publicly. Graceful SIGTERM, stop taking jobs, finish or release leases, drain connections and terminate within timeout. Log rotation and disk alerts.

## Scaling ladder
| Stage | Trigger | Change |
|---|---|---|
| V0–V1 single node | Small validated workload | Compose, bounded queues, basic metrics |
| Growing | Sustained resource/latency pressure | Reduce load, tune and separate worker only when affordable; data already external |
| V2 replicated | Independent hotspots or availability need | Load balancer, stateless API replicas, gateway replicas, Aiven Valkey adapter, managed queue/cache, DB pooling/replication |
| V3 enterprise | Measured complexity and customer SLA | Evaluate orchestrator/Kubernetes, regional isolation, managed HA, autoscaling |
Aiven managed Kafka is a validation-gated V0.3 outbox consumer, never a mandatory stage in the job path; no local broker or sharding. PostgreSQL partitions only after query plans, retention and operational analysis. Read replicas may be stale; read-your-write flows use primary. PgBouncer with Prisma version-compatible configuration; migration path uses direct connection if required. Reserve DB connections for admin/migrations.

## Frontend scaling
Cloudflare Workers scales separately; verify OpenNext support, quota, CPU, bundle and cache behavior (chapter 19). No tenant data in shared caches. If a Node fallback is approved, use identical builds, consistent server-action keys where required and shared public cache invalidation. Validate proxy streaming without unbounded buffering and upgrade timeouts. Socket.IO HTTP polling requires sticky sessions across gateway replicas; standard Valkey/Redis pub/sub adapter does not provide connection state recovery, so retain REST delta sync.

## SLO and initial load-test profile (proposed)
Measure on same ARM64 footprint with a seeded DB: concurrent humans, event-driven connected agents (not periodic 60s polling default), HTTP + WebSocket traffic, external agent reconnect storms, chat message bursts (validating coalescing + zero redundant LLM calls), DB pool saturation (5-connection budget), queue backlog & recovery, AI provider outages, and tenant fairness; start conservative launch profile and ramp gradually to find failure boundary. Apply chapter 37 launch tests. Require ordinary API p95 < 500 ms excluding provider execution, p95 message fan-out <= 2s healthy network, <1% unexpected errors, zero durable lost/duplicated messages; **do not claim unverified server capacity**. Track CPU, RAM, disk, DB connections, queue wait, p50/p95/p99 latency, error rate, throughput, retries, saturation and cost. Use tenant fairness and reconnect/fallback-poll jitter to prevent synchronized spikes. Preserve global limits until representative benchmarks justify changes.

## Operations
Structured JSON logs, request/correlation IDs, redact payloads and credentials. Metrics: HTTP latency/error, DB pool/waits, queue oldest age, outbox pending, sockets, active agents, delivery failure, disk, backup age. OpenTelemetry trace across API/outbox/worker, sample and cap cardinality (no tenant IDs as unbounded metric labels). Use Sentry Cloud, sampled OTel, Pino and the custom owner dashboard; no Grafana deployment. Alert on actual symptoms. Have incident and rollback runbooks, test backups and check provider usage monthly. Free infrastructure is a launch constraint, not an enterprise SLA.

## Retrieval workload
Run bounded ingestion/embedding dispatch jobs on AWS shared worker pool with separate queue/concurrency and resource limits; **all AI inference (LLM and embeddings) runs strictly outside the small EC2 instance** via approved external providers. PostgreSQL/pgvector is initial retrieval store; Cloudflare frontend unchanged. Never claim free embeddings; preserve messaging latency, scale ingestion independently when measured.

## New workloads
Bound memory retrieval and verification jobs by tenant, isolate heavy embeddings from chat; no mandatory verifier model or per-agent workers. Aggregate owner telemetry asynchronously. Desktop distribution uses Windows CI and signed release artifacts, not AWS build resources; measure extra connection and sync load. Existing Cloudflare web/AWS-first backend unchanged. Review free quotas, signing and inference costs before any purchase; V1.5 is a future gate.

## Public SaaS capacity and unit economics
Before opening signup, load-test API/realtime/queue/ingestion with mixed tenants; establish configurable global and tenant budgets, signup feature flag, free-plan metering and capacity alert thresholds. Observe costs per active workspace; protect essential export/delete and recovery. Do not assume free infrastructure supports commercial SLA, public scale or paid plans. Review provider terms and budget before launch; scale only with explicit approval for spend. Chapter 27 defines proposed V1.6 monetization.
