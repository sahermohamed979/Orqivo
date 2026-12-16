# Infrastructure and scaling rules

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.

- Cloudflare Workers frontend; AWS-only backend via outbound Tunnel; Oracle disabled until owner approval, no public DB/Aiven Valkey. R2 private storage behind interface; external YugabyteDB Aeon, Aiven Valkey and Cloudflare Queues. **All AI inference strictly outside EC2.** No persistent user data or files on VM. ARM64-compatible images and CI build off VM.
- Do not assume free tier guarantees. Monitor actual quotas, CPU/RAM, queue age, DB saturation and disk; separate evictable cache and durable queue. Add capacity by measured need.
- Docker Compose first, modular boundaries, no Kubernetes/local Kafka/sharding without ADR; Aiven Kafka approved after gate. Stateless replicas, durable sync, sticky sessions if HTTP polling. Secrets outside Git, least privilege.
- CI independent web/backend, compatibility gates and safe migrations. Immutable image digests, health checks, graceful shutdown and rollback. Off-VM encrypted backups with actual restore drill.

- Public launch needs measured capacity (preserving global limits until representative benchmarks justify changes), signup throttles/feature flag, budget monitoring and tenant/account/global limits; no unlimited free hosting or paid spend claims.
