# 30 — Free-first infrastructure, storage minimization and resilience

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


**Synvora — Revision 2.2 baseline (updated from V1.6).** Binding architectural scope; proposed numeric operating limits below must be disclosed and validated before signup opens. This is documentation, not deployed infrastructure. Chapter 31 is authoritative; this chapter and rule 18 elaborate storage and recovery. AWS is the only initial compute host. No WhatsApp, Telegram or email messaging integrations; in-app communication and notifications only. Identity uses Better Auth (Google OIDC + passkeys); official REST/MCP/CLI/webhook agent connections remain in scope.

## 1. Physical topology and routing

```mermaid
flowchart LR
 C[Web / future desktop / permitted AI agents] --> E[Cloudflare DNS / CDN / WAF]
 E --> F[Next.js OpenNext UI Worker]
 E -->|direct REST/MCP where safe| T
 F --> T[Cloudflare Tunnel]
 E -->|WSS| T
 T --> A[AWS EC2: NestJS / Fastify / Socket.IO / MCP]
 A --> D[(Aeon Serverless Postgres)]
 A --> R[(Aiven Valkey: cache / presence / fan-out)]
 A -->|signed authorization| C
 C -->|direct authorized upload / download| S[(Private R2 Standard)]
 A --> S
 D --> O[Outbox dispatcher on AWS]
 O --> Q[Cloudflare Queues]
 Q -->|HTTP pull| W[AWS Node worker]
 W --> D
 W --> S
 W --> R
 W --> M[Approved model providers / BYOK]
 O -. noncritical event stream .-> K[Aiven Kafka gated]
 T -. future replica .-> B[Oracle A1 disabled]
 B -. future shared data .-> D
```

- No local PostgreSQL, Redis, Kafka, Coolify, Kubernetes, model inference or persistent user payloads on AWS. Deploy a single ARM64 image set with API and worker entrypoints. Build off-host. Do not open application ports publicly; use outbound tunnel and restricted administration.
- AWS observed initial Free Plan: $100 credit, expiry June 13, 2027 or earlier depletion. Verify actual remaining balance. Never activate paid-only features, upgrade, create a second compute node or spend without explicit authorization. Begin migration planning at 50% credits remaining, restrict intake at 25%, and rehearse export/migration before expiry. AWS Free Plan is a temporary proof-of-concept, not a sustainable free production SLA.
- No dedicated paid load balancer initially. One AWS VM is a compute SPOF; multiple containers on it do not create HA. On independently available Oracle, reuse the same immutable images, external data services, private tunnel and stateless sessions. Owner approval, cost review, ARM64 smoke tests, capacity check and cross-node failure drills required before enabling `ORACLE_ENABLED`. Start as a warm standby; active-active only after application health-aware routing, shared auth, cross-node socket fan-out, independent job leases and capacity testing. Same-tunnel connector replicas do not guarantee application health-based failover. Paid Cloudflare LB and Kafka cluster are later opt-in.

## 2. Managed service budget (provisional allowances from prior design; verify current terms and account eligibility)

| Component | Free-first choice | Published allowance / constraint | Internal admission target |
|---|---|---|---|
| Frontend/CDN | Cloudflare Workers Free + OpenNext | Workers limits apply; public cache only | 70% daily quota warning; 85% degrade optional routes |
| Compute | AWS Free Plan eligible EC2 | Temporary credits | track daily burn, no paid-only features |
| Database | YugabyteDB Aeon Serverless Postgres | 100 GiB, 2 vCPU, 16 GiB shared by account | 5 GiB logical live data soft budget, 10 GiB hard admission budget initially, including estimated indexes/derived data; measure actual provider bytes separately |
| Cache | Aiven Valkey Free | Verify instance memory, maxmemory, connections and free eligibility | 70% of verified maxmemory; initial ceiling 350 MiB only if supported |
| Queue | Cloudflare Queues Free | 10k ops/day; 24h retention | 7k ops/day operating target, count write/read/ack/retry, budget poll overhead |
| Object storage | Cloudflare R2 Standard | 10 GB-month, 1M Class A, 10M Class B/month; direct egress free | 8 GB aggregate stored + reserved, 700k A / 7M B monthly operating targets |
| Independent backup (optional) | Backblaze B2 | verify first 10 GB free, egress and transaction limits in account | off by default until no-overage configuration and recovery tested |
| Event streaming | Aiven Kafka Free | Prior proposed 5 topics / 2 partitions each, 250 KiB/s ingress and aggregate egress; verify | 175 KiB/s each direction initially, bounded replay/retention |
| AI APIs | approved provider / BYOK | provider-specific billing | disabled without approved key and explicit token/cost allowance |

Account-wide usage includes other projects, backups, object versions, incomplete multipart uploads and overhead. Provider terms can change; read linked official documentation and the actual console before activating. R2 usage above allowance may be billed; application limits are not provider-level hard billing guarantees. Verify billing/cap settings and fail closed on missing or stale usage data, or use a local-only dev adapter until authorized. Do not enable paid plans, automatic upgrades or overage billing; verify each provider account. No additional paid resource or trial credit spend without permission. Never call budget alerts a hard spending cap.

## 3. Data minimization and explicit retention

Default limit per free workspace: **50 MiB total live attachments**, 10 MiB per document, 2 MiB per image after client-side optimization, max 3 attachments per message; **Free account agent cap: max 2 agents total across BYOK+BYOA and all owned workspaces** (atomic under concurrency). Global R2 cap of 8 decimal GB is split into 6 GB live objects (including pending reservations), 1 GB encrypted backup allocation and 1 GB operational reserve; account-wide 8 GB cap overrides tenant caps. Defaults are configurable downward. Keep at least one verified recoverable backup; when reserve is exhausted, pause new writes/uploads or seek owner approval rather than delete the last verified copy.

| Data | Canonical storage | Proposed policy |
|---|---|---|
| User and agent messages | DB normalized text, attachment IDs | retain user history by default within quota; 20 KiB UTF-8 max per message, 20 MiB message-content quota/workspace; configurable opt-in expiry or explicit owner deletion with advance disclosure/export |
| Tasks/results | DB compact status, output text/reference | bound inline result to 32 KiB; larger artifacts R2 within quota; 90 days completed execution diagnostics, retain user-visible task outcome while within quota |
| Agent context | generated on demand | last 20 messages or bounded 8k-token delta context plus conversation overrides and authorized retrieval; **never send entire conversation history**; **zero LLM call when no relevant work exists** (coalesce consecutive messages) |
| Memory/RAG | approved facts and deduplicated chunks in DB | 1000 memory records/workspace and 2000 active chunks/workspace initially; max 2 KiB approved memory / 4 KiB chunk; retention configurable, review stale memory, respect source revocation |
| Embeddings | DB vector per unique authorized source/model revision | embed selectively; no embedding every chat by default, reuse within identical tenant/ACL/model scope; delete stale vectors on revocation; benchmark dimensions and index overhead |
| Presence / typing | Aiven Valkey TTL | 30–60 seconds, debounce heartbeats; never persist each heartbeat |
| Cache | Valkey and bounded browser query cache | TTL minutes; no raw conversation in shared CDN; clear private client state on logout / workspace switch |
| Queue and outbox | Cloudflare Queues + DB | IDs only; target 2 KiB payload; retain unfinished work until resolved; terminal event/dedup metadata 30 days or longer if replay horizon requires |
| Logs and metrics | bounded VM logs / external monitoring | 7 days or 100 MiB local log total target; redact tokens, prompts, files, chat text and PII; sampled traces, no raw model chain of thought |
| Security audit | DB compact actor/action/outcome metadata | 90 days baseline, extend for explicit legal/security requirement; no full request payload |
| Pending uploads | R2 / DB reservation | 15-minute upload intent; reconcile after 1 hour; expire abandoned multipart uploads within 24h where supported |
| Deleted attachments | R2 / DB | revoke new access immediately, tombstone, delete when no references and no approved backup/legal hold; reconcile and verify actual removal |
| Backups | encrypted off-host storage | 3 daily + 1 weekly only if reserve allows; preserve last verified good backup; record expiry, restore tests and deletion tombstones |

Quota accounting is transactional: reserve bytes before issuing upload token; count live, pending and deletion-in-progress bytes; release only after confirmed object deletion or verified reservation expiry. Reject quota overflow with typed `QUOTA_EXCEEDED`, allow export/deletion even if normal writes blocked. No silent history deletion, no unapproved retention changes, no arbitrary splitting across free accounts. Never store raw provider prompts/responses redundantly. Reuse references instead of duplicate JSON. Cache miss may fall back to database for permitted reads with rate limiting; security authorization fails closed if authority unreachable.

## 4. Attachment pipeline — no persistent files on EC2

1. Browser checks type, pixel count and size; compress images locally to WebP/JPEG (target 150–300 KiB, max 1600 px long edge, preserve readable text, strip EXIF/GPS; preserve original only on explicit authorized request within quota). Use a worker thread for compression if needed. Do not alter signed PDFs or documents silently. Reject videos and archives initially; no arbitrary executable/HTML/SVG preview.
2. API authenticates workspace/room, validates entitlement and reserves bytes globally and per tenant. Issue single-use upload intent with random immutable object key, short expiry, exact signed Content-Length when supported, content type and checksum. Validate actual bytes regardless; if enforceable size cannot be achieved with presigned PUT, use a bounded streaming upload gateway that rejects beyond byte limit, not an unrestricted public endpoint. Do not buffer in RAM or persist on EC2.
3. Client sends directly to private R2 Standard; never use public bucket URLs, base64, database BLOBs or VM disk. Verify object size/type/signature/digest, safely scan or quarantine. If bounded scanning unavailable, block unsupported files and fail closed; no claim of malware-free files.
4. DB stores object key, tenant, reference, size, content type, digest, lifecycle and scan state only. Allow downloads only after READY and authorization; issue short-lived signed GET or authorized streaming proxy. No public CDN caching for private files; CDN immutable public assets only. Dedup within identical tenant/authorization scope only; reference counts protect shared objects.
5. File worker streams bounded chunks for approved RAG extraction, without persistent copies; limit page count, decompression, extracted text, embedding cost and concurrency. Use bounded ephemeral tmpfs only when necessary, wipe immediately. Scheduled reconciliation cleans unreferenced objects, expired pending uploads and stale versions; provider usage is monitored independently of app counters.

Example sizing (decimal GB approximation): 6 GB live storage at 250 KB per optimized image ≈ 24,000 images if there are no documents or other objects; mixed files and backup/operations constraints lower actual capacity. 50 MiB workspace cap may allow about 200 images of that size; this is not an entitlement to unlimited users.

## 5. Durable events, caching and data query

- DB transaction persists message/task and outbox. Dispatcher claims bounded batches, sends minimal ID to Cloudflare Queues, persists publish state. HTTP pull consumer on AWS uses adaptive polling, visibility lease, bounded retry and ACK after DB commit; **external BYOA agents use event-driven wake-up (push / SSRF-guarded signed webhooks) by default**, with adaptive polling only as fallback. Queue is at-least-once; consumer-side unique event/dedup record protects DB effects. External effects with unknown outcome require reconciliation; do not blindly repeat. Re-publish accepted unfinished tasks after 24h queue expiry from durable state. DLQ retains compact failure record in DB even if queue DLQ expires. Keep incomplete work bounded with per-tenant backpressure.
- Aiven managed Kafka is an approved, validation-gated V0.3 independent replayable stream from the outbox for analytics and domain events; never place Kafka inline between Queues and worker or rely on one broker as HA. Later evaluate replicated broker topology, replicated topics, retention/compaction and independent failure domains; local dev broker only by explicit profile off AWS.
- TanStack Query client cache with cursor pagination + delta sync (30 messages/page, bounded 5 cached pages per room), virtualized lists, streaming without unbounded buffering, dedup and batched updates; initial authorized server-side fetch. Clear on logout and tenant change. Cloudflare CDN public immutable assets; no private cache. Aiven Valkey distributed cache, short TTL, key scoped by tenant, jitter and invalidation; test actual Valkey/Socket.IO adapter compatibility and memory and connection budgets before replicas. One AWS node can use local bounded fan-out while keeping durable DB catch-up; multi-node mode requires shared fan-out or a verified alternative. Use WebSocket-only for replica mode or configure sticky sessions for polling. Reconnect delta sync fetches missed sequence IDs.
- Aeon **Serverless Postgres** is distinct from other YugabyteDB cluster products. Do not assume their extensions/features transfer. V0.1 gate: test actual free offering, TLS, region, Prisma migrations, supported PostgreSQL version, constraints, `FOR UPDATE SKIP LOCKED`, transaction isolation, RLS or equivalent tenant authorization, pool limits, pgvector extension and index/query behavior, backup/restore. If any mandatory requirement fails, record blocker; do not provision paid cluster or silently switch to Neon. Use parameterized SQL, tenant composite keys, cursor indexes, selective projections, bounded pool, `EXPLAIN ANALYZE`, batched writes, no N+1, no unbounded `SELECT *`/offset scans. No unapproved database changes. Search can initially use authorized full-text retrieval if vector gate fails, with owner approval and clear feature labeling.

## 6. Failure matrix and acceptance

| Failure | Initial behavior | Future improvement |
|---|---|---|
| AWS VM / tunnel | API/realtime/worker unavailable; external DB/files remain; queue may expire and outbox remains | activate independent Oracle node after gate; health-based failover and reconnect tests |
| DB | stop writes / authorization-dependent reads; retry with jitter, preserve pending queue; no false success | verified managed HA/PITR and independent backup |
| Cache | bounded DB fallback for allowed reads; ephemeral updates can degrade | independent cache redundancy if justified |
| Queue | keep durable unfinished work in DB; retry/reconcile, stop new heavy tasks on budget limit | optional alternative adapter after explicit decision |
| R2 | keep pending/quarantined; no local fallback or lost metadata; stop new uploads | independent encrypted copies and tested recovery |
| Cloudflare-wide | shared failure domain remains (edge/tunnel/queue/R2) | independent DNS/edge/storage/queue recovery strategy when funded |
| AI provider | pause or fall back only within user-approved model/cost policy | multiple approved providers, circuit breakers |

Initial RPO target <=24h, RTO target <=4h after compatible compute provision and restore rehearsal; no guaranteed SLA. Monitor AWS credit burn/disk/RAM, database and object capacity, quota reservations, orphan count, queue age, cache hit rate, provider limits and backup age. Test concurrent quota races, forged upload, oversized objects, expiry, ACL revocation, cross-tenant isolation, provider limits, backup restore, VM loss and Oracle-disabled configuration before public signup. Demonstrate no durable payload on AWS filesystem. Rehearse cutover before AWS expiry; no production deletion, upgrade or migration without approval. Full elimination of SPOFs is not achievable with a single free compute node or unverified managed tiers.
