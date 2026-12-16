# 38 — Free-first resource budgets
Target $0 recurring infrastructure spend, not guarantee. Keep AI inference outside EC2, avoid periodic polling defaults (use event-driven wake-up + message coalescing + zero LLM calls when no relevant work), and enforce the Free account max 2 agents total cap (BYOK+BYOA across all workspaces) atomically to protect free ceilings. AWS Free Plan/credits temporary; verify actual account, eligible instance, Standard CPU credits, EBS, snapshot, IPv4, data transfer, region and expiration before any deployment. Never upgrade, enable paid-only resources or spend automatically. Billing alerts are not hard caps. External AI BYOK/BYOA may cost user; payment processors may charge per transaction. No live checkout until approved.

| Service | Provisional app operating ceiling | Verification required |
|---|---|---|
| AWS EC2 | 2 vCPU / 2 GiB assumed; reserve RAM; credit runway | actual instance/credit expiry, CPU/EBS/network charges |
| Workers | 70k invocations/day | current account and all projects |
| Queues | 7k operations/day incl writes, reads, ACK, retries/poll | actual free limit and retention |
| R2 | 8 GB aggregate incl pending/backup/version; 6 GB live; 700k A / 7M B monthly | actual storage-month and op allowances; billing settings |
| Aeon | 5 GiB soft, 10 GiB hard initial logical operating cap | actual shared free resources and measured index overhead |
| Aiven Valkey | 70% verified maxmemory; provisional 350 MiB if supported | free eligibility, memory, connections, bandwidth, eviction |
| Aiven Kafka | 175 KiB/s ingress and aggregate egress; bounded retention/replay | free eligibility, 5 topics/2 partitions, rate caps, disk |
| Monitoring/CI | sampled/redacted bounded telemetry and builds | current free allowance |

Reserve capacity for accepted jobs, backup and essential ops; meter provider overhead and other account projects. At 70% warn/reduce optional, 85% pause discretionary work, at actual safe admission ceiling reject new resource work; numbers configurable by measurement. If usage stale/unknown, stop new spend-prone work, allow authorized export/delete/recovery where budget permits. Hard transactional application quotas are not provider billing caps. Record current provider console limits, region, plan, date and account verification evidence before activation. Preserve existing global resource limits until representative benchmarks justify changes. Plan AWS migration before expiry but Oracle stays off until separately approved; pause safely if no free compute remains.

Chapter 43: public landing/static demo avoid origin traffic, model calls and job creation. Include public assets/Worker requests and demo traffic in verified Cloudflare budgets. No spend guarantee; pause optional live activity before budget exhaustion; no automatic paid upgrade.
