# Infrastructure and scaling rules

> V1.8 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Close Version features are design references only, not implementation instructions.

- Cloudflare Workers frontend; AWS-only backend via outbound Tunnel; Oracle disabled until owner approval, no public DB/Redis. R2 private storage behind interface; external YugabyteDB Aeon, Upstash and Cloudflare Queues. No persistent user data or files on VM. ARM64-compatible images and CI build off VM.
- Do not assume free tier guarantees. Monitor actual quotas, CPU/RAM, queue age, DB saturation and disk; separate evictable cache and durable queue. Add capacity by measured need.
- Docker Compose first, modular boundaries, no Kubernetes/local Kafka/sharding without ADR; Aiven Kafka optional after gate. Stateless replicas, durable sync, sticky sessions if HTTP polling. Secrets outside Git, least privilege.
- CI independent web/backend, compatibility gates and safe migrations. Immutable image digests, health checks, graceful shutdown and rollback. Off-VM encrypted backups with actual restore drill.

- Public launch needs measured capacity, signup throttles/feature flag, budget monitoring and tenant/global limits; no unlimited free hosting or paid spend claims.
