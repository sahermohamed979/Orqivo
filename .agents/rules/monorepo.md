---
trigger: always_on
description: "Synvora V2.2 release lock, approved stack, launch profile, zero-cost protection, and pnpm/Turborepo rules"
---

# Monorepo & Synvora V2.2 Release Lock

Canonical sources: `START-HERE.md`, `AGENTS.md`, `stack/31-active-architecture-contract.md`, `stack/10-implementation-plan.md`, `stack/38-zero-cost-protection.md`, `stack/43-balanced-portfolio-and-launch.md`, `stack/rules/01-general.md`, `06-infrastructure.md`, `13-desktop.md`, `18-free-first-data-and-resilience.md`, `19-version-and-byoa.md`, `28-balanced-portfolio-launch.md`.

- **Active release lock (V2.2)**: Only implement V0.1–V1.0 sequentially (development Aeon compatibility complete, Better Auth and Identity System pending). Promoted C4 scope (Free/Pro/Business lifecycle, manual activation, invoices, sandbox billing) is active; **live payments**, Oracle (`ORACLE_ENABLED=false`), Kubernetes runtime, desktop/Tauri (`13-desktop.md`), extra compute/HA/replicas, advanced workflows/memory, local LLMs / on-EC2 AI inference, Grafana, and Coolify remain deferred/closed.
- **Approved infrastructure**: AWS EC2 ARM64 via Docker Compose (Kubernetes-ready design only, no runtime); Cloudflare DNS/WAF/Turnstile/Workers/OpenNext/Tunnel/Queues/R2; external YugabyteDB Aeon Serverless Postgres + Prisma 7 (`@prisma/adapter-pg`); Better Auth (Google + passkeys + DB sessions); **Aiven Valkey Free**; **Aiven Kafka Free** (noncritical, `KAFKA_ENABLED=false` until validated). Zero-cost-first; preserve `43` launch profile limits (`50 RPS`, `25` in-flight, `100` sockets, `5` DB pool, `10` invite-only beta workspaces) until representative benchmarks justify changes.
- **Package manager & layout**: Use **pnpm** exclusively with one root `pnpm-lock.yaml`, centralized `private: true` and `packageManager` in root `package.json`, no nested `pnpm-workspace.yaml`. Preserve `client/` (`apps/web`) and `server/` (`apps/api`). Do not create empty placeholder directories for `worker/` or `packages/` until needed.
- **Dependency gates**: Prisma 7.10.1 + `@prisma/adapter-pg` passed development database compatibility. Follow chapter 40 for runtime and migration separation. Do not install Kafka, Valkey, RAG, or AI SDK packages until their respective compatibility gates are approved, and never disable strict peer checks or supply-chain protections.
- **No unapproved actions**: Never deploy, provision cloud services, run production migrations, incur spend, claim unverified server capacity, or claim unrun tests succeeded.
