# Synvora V2.2 — BYOA, Event-Driven Agents & Scalability Alignment (2026-12-15)
Unified brand naming to **Synvora**, resolved the Free account agent cap (**max 2 agents total across BYOK+BYOA and all workspaces, atomically enforced under concurrency**), replaced polling-first / single-use-only pairing conflicts with **event-driven wake-up default** (push / SSRF-guarded signed webhooks, message coalescing, zero LLM when no relevant work, loop prevention, fallback-only adaptive polling) and **Pachat-inspired pairing links + reusable bounded pairing codes + group invitation links** (zero permanent tokens in links; independent scoped credentials per agent), added **user-defined free-text agent personas** + **conversation-specific purposes/instructions/role overrides**, enforced **never sending full conversation history**, **streaming without unbounded buffering**, and **all AI inference outside EC2**, updated stale Redis/OCI/local-inference references, added the 10-scenario load/chaos validation matrix, and synchronized `eraser/`, `stack/rules/`, `.agents/rules/`, root `AGENTS.md`, `README.md`, `PROGRESS.md`, and `SYNVORA-MASTER-ROADMAP-AR.md`. Historical entries below.

## V1.9 — AWS Free-first performance and subscriptions (2026-12-14)
Promotes C4 manual/sandbox subscriptions and early admission control; replaces Upstash default with gated Aiven Valkey, activates gated Aiven Kafka for noncritical events, retains CF Queues and DB outbox. Adds chapters 33–40, rules 20–25, 12 active diagrams, startup instructions and evidence tracker. Oracle and Kubernetes runtime remain closed. No application code, provider provisioning, rendering or benchmark performed. Historical entries below.

## Revision 1.6 — AWS-first, storage-minimized, HA-ready (2026-12-14)
AWS sole initial compute; managed data, direct private R2 uploads, quota and retention rules, Cloudflare Queues, Kafka deferred, Oracle activation gate. No external messaging channels. Preserves product/UX/Impeccable and agent protocol milestones. Documentation only; no deployment or live tests.

# Documentation revision 1.1 — Agent profiles and RAG
New: chapter 20, rule 08, versioned owner-managed profiles, knowledge grants, ingestion/embedding/retrieval and optional future memory. Updated roadmap, architecture, schema, API, security, deployment, UX, tests, backup, privacy, risks, references and canonical instructions. This is a documentation revision, not a released product version. V0.2 profiles, V0.4 profile delivery, V0.5 RAG, V1.0 acceptance, V1.3 advanced memory. Provider/model and compatibility require tests. Merge into existing project; preserve local changes and reconcile copied root AGENTS.md/workspace rules.

# Documentation revision 1.2 — memory, grounded agents, private owner console, group-first UX and PC client
Preserved revision 1.1 baseline. Added chapters 21–25, rules 09–13 and grounding evaluation template. Updated existing architecture, API, database, deployment, security, backups, frontend, product, integration, test, orchestration, risk and roadmap documents. Basic opt-in memory and grounding V0.5/V1.0; founder private dashboard V0.2–V1.0; group-first UI V0.3–V1.0; advanced memory V1.3; Windows PC V1.5 proposed. Tauri/Windows signing and external agent strict mode require feasibility tests. No code, deployment or test result implied; no 100% hallucination prevention, WhatsApp connection, E2EE or free signing guarantee. Documentation revision is not product version.

# Documentation revision 1.3 — public SaaS, agent-first navigation and monetization readiness
Added chapters 26–27, rules 14–15 and plan entitlement template. Updated architecture, roadmap, UI, owner console, privacy, security, data, contracts, tests, deployment and desktop. Agents above Groups, Light/Dark/System, public accounts/private tenant data, free MVP with quota/usage, proposed V1.6 subscription milestone. No payment provider, price or live deployment approved. No claim of implementation or validation.

# Documentation revision 1.4 — friendly user experience
Added chapter 28 and rule 16; refined navigation, design tokens, responsive behavior, onboarding, accessibility, testing and desktop parity. Preserved all previous files and infrastructure. No release milestones changed, no application code or visual tests executed.

# Documentation revision 1.5 — Impeccable
Added chapter 29 and rule 17; integrated design discovery, three proposed visual directions, owner approval, PRODUCT.md/DESIGN.md and real visual review gates. Preserved every previous document, product requirement and milestone. No code, deployment, skill execution or visual tests performed.

## 1.8 — AWS MVP + Close Version
- Separate future-only scope; active release gates aligned with Notion.
- BYOA gateway, managed Kafka optional, RAG, browser cache, Sentry, owner dashboard, subscription entitlements.
- Preserve Impeccable design and prior security details.

## V2.2
Approved Better Auth, Google, passkeys, OAuth client token rotation, layered no-Arcjet protection, explicit realtime limits. Added chapters 41–42, rules 26–27 and diagrams 13–14. Documentation only; no runtime activation.
