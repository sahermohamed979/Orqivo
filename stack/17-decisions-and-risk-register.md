# 17 — Decisions and risk register

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Accepted decisions
| ADR | Decision | Rationale |
|---|---|---|
| 001 | Next.js App Router, not TanStack Start | User preference: SEO and existing skill; TanStack Query retained |
| 002 | Cloudflare Workers for frontend, OpenNext first | Independent scaling; preserve actual Next.js; verify compatibility |
| 003 | AWS Free Plan compute only; Oracle disabled until approved | Initial budget; single node, not HA |
| 004 | NestJS + Fastify modular monolith, shared workers | Scale without premature distributed complexity |
| 005 | YugabyteDB Aeon Serverless Postgres + Prisma, Aiven Valkey, Cloudflare Queues, Socket.IO | Durable domain + async and realtime |
| 006 | Generic REST pairing + MCP/CLI/SDK | Provider-neutral connectivity; no universal compatibility claim |
| 007 | Cloudflare Tunnel, private R2 adapter | Protect origin; external durable attachments |

## Proposed / pending approval
Human opaque cookie session with NestJS authority (OIDC and auth library compatibility TBD; no platform email delivery); same-origin HTTP proxy plus separate realtime ticket; exact compatible dependency versions after spike; domain/brand; R2 account billing/usage; backup location independent of VM; task/retention quotas; V1.0 load targets. These are engineering defaults, not user-approved provider contracts. Cloudflare currently recommends vinext for new Next.js-style projects; prefer OpenNext to retain Next.js itself. If compatibility fails, document tradeoffs and request decision; do not silently switch frameworks or host.

| Risk | Impact | Mitigation / gate |
|---|---|---|
| Personal agent refuses connection or cannot wake | Critical product feasibility | Two-agent spike; only claim tested modes; SDK/manual fallback |
| Worker runtime or free CPU/bundle incompatible | High | OpenNext preview before full UI; minimize SSR; explicit paid/fallback decision |
| AWS credit expiry; future OCI capacity/idle reclamation | High | Off-VM backups, recreate infrastructure, no HA claim |
| Tenant data leak or prompt injection | Critical | Scope checks every transport, cache isolation, hard permissions, tests |
| Duplicate or infinite agent execution | High | Outbox, durable dedup, budgets, approval and cancellation |
| Webhook SSRF or stolen token | Critical | Egress controls, verification, short-lived grants, rotation |
| Queue/disk saturation | High | Bounded workloads, alerts, separate cache/queue, recovery |
| R2/identity/API charges | Medium/high | Usage measurement, quotas, explicit cost approval |
| Provider API/protocol changes | High | Compatibility matrix, version pins, contract tests |
| Backup not restorable | High | Fresh restore drill before public release |

Owner of each gate: implementation lead unless explicitly delegated. Update ADR with date, evidence, alternatives, consequences and rollback. No actual deployment, performance or provider tests have been completed in this documentation package.

## Proposed ADR 008 — Profile and knowledge
Owner-managed profiles and scoped knowledge are product requirements. PostgreSQL/pgvector, phased RAG and bounded shared ingestion are proposed implementation defaults; embedding model/provider, compatible Prisma version, retention and costs require validation. Risks: cross-agent leakage, prompt injection, Arabic recall, local CPU contention, external provider retention and cost. Gate with chapter 20 tests and owner consent; fallback to explicitly labeled lexical retrieval only with scope approval.

## Revision 1.2 risk register additions
| Risk / decision | Owner / mitigation / gate |
|---|---|
| False factual claims despite RAG | AI integration lead: evidence receipts, no-answer, claim checks, labeled benchmark; V1.0 |
| Memory poisoning or stale facts | Security: opt-in, approval, provenance, revocation and adversarial test; V1.0 |
| External agent cannot follow strict format | Integration: real compatibility test/manual fallback, no guarantee; V0.4 |
| Founder account takeover | Security: immutable bootstrap, MFA/re-auth, audit and recovery test; V0.2 |
| Group history or citation leakage | Backend: membership/history and audience grants at every boundary; V0.3/V1.0 |
| Desktop token/cache theft or malicious update | Desktop lead: vault, least privilege IPC, signed updater, test packaged build; V1.5 |
| Windows signing cost/SmartScreen | Owner: verify certificate options and cost, approve before public distribution; V1.5 |
| Extra connection and embedding load | Infra: quotas, shared pools, benchmark target server; V0.5/V1.5 |
Open ADRs: Tauri vs alternative after Windows spike; embedding model and provider; founder auth/recovery; optional entailment evaluator; desktop cache encryption/auth callback. These are proposed choices, not implemented or verified.

## Revision 1.3 decisions and risks
Approved direction: public SaaS with private tenant data, private delegated dashboard, Agents-first icon rail and Groups, Light/Dark/System. Proposed: default System, workspace-based entitlements, Free/Pro/Business plans and V0.1–0.5 subscription milestone. Unresolved: brand, free quota values, signup capacity, price/currency, business/payment provider eligibility, tax/refund policy, signing and deployment costs. Risks: quota races, abuse spikes, theme cache leaks, paid entitlement drift and unsupported provider markets. Owners: engineering validates isolation/counters/capacity; founder approves pricing/provider/spend and launch policies. No paid launch until reconciled tests and explicit approval.
