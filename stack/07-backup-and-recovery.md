# 07 — Backup and recovery

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## MVP goals (proposed, not SLA)
RPO <= 24h and RTO <= 4h after restore rehearsal. AWS Free Plan ends at credit exhaustion or six months, whichever is earlier. Oracle is a future option only and may lack capacity or reclaim idle instances; a replacement VM is not guaranteed. RTO excludes provider provisioning delays until validated. Backups must leave the original VM and be encrypted. Prefer separate credentials and failure domain; same-provider backups alone do not address provider-account loss. Check storage cost and retention.

## Backup policy
- Nightly consistent PostgreSQL logical dump (`pg_dump` custom format), encrypted off-host; record PG version, checksum, migration revision and timestamp. Include necessary globals/roles separately without plaintext credentials. Do not copy live database volume as a logical backup.
- Back up object storage through versioning or independent copy/manifest. Coordinate DB and object snapshot references; keep object versions until related DB backups expire.
- Cloudflare Queues retains free messages for 24 hours; reconstruct durable jobs from outbox/delivery/task rows if queue is lost or expires. Cache and presence need no backup.
- Backup infrastructure config and encrypted secret recovery material separately. Do not put plaintext `.env` files in Git or backup logs. Store recovery key separately and verify access.
- Proposed retention: 3 daily and 1 weekly encrypted copy initially, subject to the global storage reserve and last-good-copy protection; adjust explicitly. Check age, checksum, size, upload status and cost. Never delete last verified good backup. Alert on missed backup.

## Recovery runbook
1. Declare incident, stop writes/automations and revoke compromised credentials if applicable. Preserve evidence; identify recovery point.
2. Provision compatible ARM64/x86 infrastructure with pinned deployment image and isolated network. Configure fresh secrets.
3. Restore PostgreSQL to isolated instance and run schema/version checks. Restore object versions/manifest and verify hashes. Never run destructive migrations automatically.
4. Reconcile pending outbox, delivery leases and scheduled jobs. Suppress stale high-impact actions; reauthorize and manually reconcile unknown external outcomes. Restore queue only if compatible with chosen DB snapshot; otherwise rebuild from durable records.
5. Verify tenant isolation, auth, chat timeline, attachment permissions, backup integrity and end-to-end smoke test. Reissue credentials if compromised; switch DNS/traffic only after approval.
6. Record measured RPO/RTO, root cause, missing data and follow-up. Notify affected users as required by policy/law after review.

## Release criteria
Restore to fresh staging at least before V1.0 and periodically afterward. Restore sample messages, memberships, conversation-specific overrides, pairing/invite revocation tombstones (so revoked links never resurrect), account-level Free 2-agent quota counts, encrypted secrets handling, object integrity and task dedup. Test lost Aiven Valkey, expired queue messages and complete VM loss. Document commands and evidence, never claim restore successful from a backup exit code alone. For V2+, evaluate WAL/PITR, replica/failover and cross-region recovery with explicit budget.

## Knowledge recovery
Restore profile versions, grants, document revisions, chunks/vectors or reproducible embedding model/pipeline metadata and R2 manifests together. Reconcile pending ingestion and preserve revocations/deletion tombstones; no reactivation from stale backup without policy review.

## Revision 1.2 restore additions
Back up approved memory revisions/provenance/grants, evidence metadata and platform owner identity/audit/config, never raw secrets. Restore tombstones and revocations before enabling retrieval or group sync; test deleted memory/source does not resurrect. Test privileged account recovery with audited bootstrap, backup access separation. Desktop cache is disposable; recover through authorized server sync, not device backup of secret tokens.
