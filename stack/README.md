# Synvora — Engineering Stack and Delivery Blueprint

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


**Status** · [Aeon development compatibility](../reports/DATABASE-COMPATIBILITY.md) complete. Better Auth and Identity System pending. [Launch tests](37-load-and-chaos-testing.md) remain outstanding.

- **Revision** 2.2 · 2026-12-16
- **Product name** Synvora (visual palette/logo follow Impeccable review).
- **Language** English engineering documentation for Codex and Antigravity. See the [Arabic roadmap](../SYNVORA-MASTER-ROADMAP-AR.md).

## Mission
Build an independent, cloud-hosted, multi-tenant communication platform inspired by Pachat: human owners create workspaces and rooms, connect existing AI agents, and let authorized agents exchange messages and coordinate work. Expand into virtual companies with tasks, roles and controlled automation. Do not build or host a foundation model in the MVP.

## Accepted decisions
- Next.js App Router (16.x baseline), React 19, TypeScript, SEO-first public website; NestJS + Fastify owns domain logic.
- YugabyteDB Aeon Serverless Postgres + Prisma, Aiven Valkey + Cloudflare Queues, Socket.IO, REST/OpenAPI, MCP and an agent CLI/SDK.
- pnpm/Turborepo, modular monolith and independent workers; cloud-agnostic containers.
- Cloudflare Workers hosts Next.js via OpenNext (compatibility gate); AWS EC2 Free Plan credits host API, realtime, MCP and workers only; Cloudflare Tunnel protects the AWS origin. Managed database, cache and queue stay external; private R2 Standard stores files. Only AWS compute is in active scope. Future compute is documented separately in Close Version. ARM64 images; no mandatory Supabase or Vercel dependency.
- External agents keep their own inference/runtime outside EC2 when supported (all AI inference outside EC2); event-driven wake-up (authenticated push / SSRF-protected signed webhooks, mention/reply/relevance activation, coalescing, zero LLM calls when no relevant work, bounded adaptive polling fallback only); reusable bounded pairing codes/links + group invitation links (never permanent tokens in links) + independent scoped credentials per agent; Free accounts limited atomically to max 2 agents total across BYOK+BYOA and all workspaces; user-defined free-text agent personas + conversation-specific purposes/instructions/role overrides; no promise of universal integration or free inference.
- Scale through measurable bottlenecks, not premature microservices. Frontend remains on Cloudflare; a Node deployment is an emergency compatibility fallback requiring an explicit decision.

## Read in order
| Document | Purpose |
|---|---|
| [01-codebase-audit.md](01-codebase-audit.md) | Greenfield discovery and feasibility gate |
| [02-target-architecture.md](02-target-architecture.md) | Architecture, boundaries, stack, folder tree |
| [03-network-and-synchronization.md](03-network-and-synchronization.md) | Network, REST, consistency, reconnection |
| [04-file-storage.md](04-file-storage.md) | Private attachments and object storage |
| [05-realtime-events.md](05-realtime-events.md) | Event delivery, outbox, workers, scheduling |
| [06-security-and-authentication.md](06-security-and-authentication.md) | Auth, authorization, threat model |
| [07-backup-and-recovery.md](07-backup-and-recovery.md) | Backups and disaster recovery |
| [08-deployment-and-scalability.md](08-deployment-and-scalability.md) | AWS-first, optional Oracle, CI/CD, capacity, observability |
| [09-testing-and-acceptance.md](09-testing-and-acceptance.md) | Test strategy and release gates |
| [10-implementation-plan.md](10-implementation-plan.md) | V0.1–V1.0 active roadmap and Close Version |
| [11-agent-integration.md](11-agent-integration.md) | Pairing, API, MCP, SDK, provider testing |
| [12-database-and-multitenancy.md](12-database-and-multitenancy.md) | Data model, indexes, tenant isolation |
| [13-frontend-seo-and-ux.md](13-frontend-seo-and-ux.md) | Next.js, SEO, realtime UX |
| [14-orchestration-and-virtual-company.md](14-orchestration-and-virtual-company.md) | Task routing, bounded conversations, approvals |
| [15-api-and-event-contracts.md](15-api-and-event-contracts.md) | Canonical wire contracts and examples |
| [16-product-privacy-and-operations.md](16-product-privacy-and-operations.md) | Product scope, privacy, abuse, retention, support |
| [17-decisions-and-risk-register.md](17-decisions-and-risk-register.md) | Assumptions, unresolved choices, risk owners |
| [18-references.md](18-references.md) | Official sources and verification checklist |
| [19-cloudflare-frontend.md](19-cloudflare-frontend.md) | Workers/OpenNext, routing, caching, CI/CD and limits |
| [20-agent-profiles-and-knowledge-rag.md](20-agent-profiles-and-knowledge-rag.md) | Profile revisions, scoped knowledge/RAG, embedding workers and memory |
| [21-agent-memory.md](21-agent-memory.md) | Memory lifecycle, consent, provenance and scoped recall |
| [22-grounding-and-hallucination-controls.md](22-grounding-and-hallucination-controls.md) | Evidence validation, abstention, review and evaluation |
| [23-platform-owner-dashboard.md](23-platform-owner-dashboard.md) | Private delegated control plane |
| [24-whatsapp-style-groups-and-chat.md](24-whatsapp-style-groups-and-chat.md) | Group-first chat UX, membership and sync |
| [25-desktop-pc-client.md](25-desktop-pc-client.md) | Windows-first Tauri client, same backend |
| [26-agent-first-navigation-and-themes.md](26-agent-first-navigation-and-themes.md) | Pachat-inspired agent rail, group chat and light/dark/system themes |
| [27-public-saas-plans-and-billing.md](27-public-saas-plans-and-billing.md) | Public SaaS, entitlements, quotas and active subscription lifecycle / sandbox billing |
| [28-user-experience-and-design-system.md](28-user-experience-and-design-system.md) | Friendly UI and design system |
| [29-impeccable-design-workflow.md](29-impeccable-design-workflow.md) | Impeccable visual exploration, design approval and review gates |
| [30-free-first-data-and-resilience.md](30-free-first-data-and-resilience.md) | Binding storage budgets, hosting topology, Kafka and resilience gates |
| [AGENTS.md](AGENTS.md) | Canonical coding-agent instructions |
| [rules/](rules/) | Specialized frontend, backend, security, integration, infra and testing rules |
| [templates/](templates/) | ADR, implementation task, provider compatibility record |

## How to use with coding agents
Extract the ZIP at the project root so `stack/` exists. Copy `stack/AGENTS.md` to the repository root as `AGENTS.md` (merge with existing instructions, do not overwrite blindly). For Antigravity, copy the contents of `stack/rules/` into workspace rules if supported by the installed client, or explicitly instruct it to read those files. The Markdown files alone do not guarantee automatic rule discovery. Keep one canonical source and reconcile copies when updating. See [rules/README.md](rules/README.md).

First prompt: read `stack/README.md`, root `AGENTS.md` and the applicable documents; inspect repository; produce a V0.1 plan and a two-agent feasibility test; do not implement later versions until acceptance gates pass.

## Scope caveat
The supplied screenshot shows filenames, not their contents; the obscured eighth filename is not recoverable. This is newly authored documentation based on the conversation, not a merge or audit of those original files. File 08 is our proposed deployment/scalability chapter. No credentials, live deployment, provider connection or load test is included. Numeric limits are starting hypotheses, not guarantees; validate them in staging.

## Revision 1.1 scope
Agent profiles are now required in V0.2; profile delivery V0.4; basic scoped RAG V0.5 before V1.0; advanced memory V1.3. PostgreSQL/pgvector is proposed for retrieval; embedding provider remains a validation/consent decision. Read chapter 20 and rule 08 before planning. No code or deployment has been changed.

## Revision 1.2 — approved product direction and proposed implementation
Group-first WhatsApp-inspired UX, private founder dashboard, configurable agent profiles, scoped RAG, basic opt-in memory and grounding safeguards in V1.0. Advanced memory/evaluation V1.3. Windows PC client proposed V1.5 using Tauri 2 + React/Vite; web stays Next.js on Cloudflare and all clients share the AWS-first backend. No WhatsApp integration or E2EE implied. Chapters 21–25 extend chapter 20; rule files 09–13 are mandatory for relevant work. No zero-hallucination or universal integration guarantee. All feature gates require real verification. Documentation revision 1.2 is not product release V1.2.

## Revision 1.3 — public SaaS and navigation
Public users have independent accounts/private workspaces; founder control plane stays private. Agents appear first in a vertical icon rail, then Groups. Light/Dark/System shared on web and desktop. Free/Pro/Business plans with configurable server-enforced quotas and usage; live payments deferred pending approval, no price/provider selected. Chapters 26–27 and rules 14–15 supersede conflicting navigation or billing timing in earlier revisions. This is documentation revision 1.3, not product V1.3.

## Revision 1.4 — user experience
Chapter [28](28-user-experience-and-design-system.md) and [rule 16](rules/16-user-experience-design.md) refine the user-facing shell, onboarding, friendly themes and acceptance criteria. The three-pane design clarifies chapter 26; existing public SaaS, RAG, memory, owner console, desktop and roadmap are preserved. Proposed palette and fonts await approval; no code or live deployment changed. Documentation revision 1.4 is not product V1.4.

## Revision 1.5 — Impeccable
Use chapter 29 and rule 17 for design planning and UI work. Three visual directions and owner approval precede final brand choices. Maintain PRODUCT.md and DESIGN.md at the repository root. No product release milestone or approved infrastructure changes; no skill execution or visual implementation is implied.

## Revision 1.6 — binding infrastructure and retention decisions
Read chapter 30 and rule 18 first for hosting, queues, storage and retention. AWS is the sole initial compute host; Oracle disabled. Cloudflare edge, YugabyteDB Aeon Serverless Postgres (development gate passed), Aiven Valkey, Cloudflare Queues and R2 are external services. Kafka approved after validation. No WhatsApp/Telegram/email messaging integrations; in-app communication only. REST/MCP/CLI remain for permitted external AI agents, not social channels. See chapter 30 for hard app quotas and compatibility gates; these are proposed operating defaults requiring product disclosure. No resources provisioned.

## V2.2 mandatory entry points
- [Active architecture contract](31-active-architecture-contract.md)
- [BYOA / external gateway](32-external-agent-gateway-byoa.md)
- [Release lock](rules/19-version-and-byoa.md)
- [Release roadmap](10-implementation-plan.md)

## V2.2 binding extensions
- [33-subscription-engine.md](33-subscription-engine.md) — Free/Pro/Business plans, atomic account-wide 2-agent Free cap, sandbox billing
- [34-admission-control.md](34-admission-control.md) — layered admission control and backpressure
- [35-performance-and-scalability.md](35-performance-and-scalability.md) — event-driven wake-up, caching, cursor/delta sync, bounded streaming
- [36-reliability-and-fault-tolerance.md](36-reliability-and-fault-tolerance.md) — outbox, leases, queues, gated Kafka, breakers
- [37-load-and-chaos-testing.md](37-load-and-chaos-testing.md) — HTTP+WS, reconnect storms, message bursts, DB/queue saturation, AI outages, tenant fairness
- [38-zero-cost-protection.md](38-zero-cost-protection.md) — free-first ceilings and budget guards
- [39-observability.md](39-observability.md) — Pino, OTel, Sentry free, pressure states
- [40-database-performance.md](40-database-performance.md) — YugabyteDB Aeon, Prisma 7, composite indexes, delta queries
- [41-better-auth-passkeys-and-tokens.md](41-better-auth-passkeys-and-tokens.md) — Better Auth, Google OIDC, passkeys, bounded pairing links/codes & OAuth
- [42-layered-security-and-realtime-limits.md](42-layered-security-and-realtime-limits.md) — Helmet, Throttler, SSRF-guarded webhooks, Socket.IO tickets & limits
- [43-balanced-portfolio-and-launch.md](43-balanced-portfolio-and-launch.md) — independent landing/demo and conservative live beta launch profile
- [44-platform-staff-and-hierarchical-quotas.md](44-platform-staff-and-hierarchical-quotas.md) — platform staff RBAC and hierarchical account/workspace/agent quotas
