# Rule 18 — Free-first infrastructure and data minimization

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


Read chapter 30 before implementation; chapter 31 is authoritative over older hosting/queue/storage defaults. AWS is the only initial compute node; `ORACLE_ENABLED=false`; `KAFKA_ENABLED=false` by default until required Aiven validation passes. Never upgrade plans, provision additional compute or enable paid services without explicit owner approval. External Aeon Serverless Postgres (compatibility gate), Aiven Valkey, Cloudflare Queues and private R2 Standard; no persistent user data, local DB/Redis, model runtime or build cache on VM. Do not claim HA on one node. No WhatsApp/Telegram/email messaging integration; authorized agent protocols remain.

- Enforce per-workspace and account-wide quotas transactionally; reserve uploads before signing; count pending uploads, backups, versions and provider usage. Fail closed at quota or when billing state is unknown. Alerts are not billing caps.
- Direct private file upload/download, client-side bounded image optimization, no base64/BLOBs, no public private-content cache. Verify size/signature, quarantine until safe, clean orphan objects and honor deletion/tombstones. No silent history deletion; offer export/delete and disclose retention.
- Compact normalized text, minimal event IDs, scoped dedup, bounded pagination/context/embedding/metrics and log rotation. No raw prompts, tokens, transcripts in logs, duplicate payloads or unbounded jobs.
- Durable DB outbox, HTTP pull queue, leases, ACK after commit, bounded retries, idempotency and recovery after queue expiry. Aiven Kafka gated V0.3 outbox consumer, not inline dependency.
- Gate exact Aeon plan, Prisma/pgvector/transactions/tenant isolation, Redis adapter, OpenNext, backup restore, disk limits and failure drills. Oracle activation needs explicit owner approval, same-image smoke test, failover and capacity evidence. No false deployment/benchmark claims.
