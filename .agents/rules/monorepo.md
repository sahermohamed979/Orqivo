---
trigger: always_on
description: "V1.9 release lock, approved stack, zero-cost protection, and pnpm/Turborepo rules"
---

# Monorepo & V1.9 Release Lock

Canonical sources: `START-HERE.md`, `AGENTS.md`, `stack/31-active-architecture-contract.md`, `stack/10-implementation-plan.md`, `stack/38-zero-cost-protection.md`, `stack/rules/01-general.md`, `06-infrastructure.md`, `13-desktop.md`, `18-free-first-data-and-resilience.md`, `19-version-and-byoa.md`.

- **Active release lock (V1.9)**: Only implement V0.1–V1.0 sequentially. Promoted C4 scope (Free/Pro/Business lifecycle, manual activation, invoices, sandbox billing) is active; **live payments**, Oracle (`ORACLE_ENABLED=false`), Kubernetes runtime, desktop/Tauri (`13-desktop.md`), extra compute/HA/replicas, advanced workflows/memory, local LLMs, Grafana, and Coolify remain deferred/closed.
- **Approved infrastructure**: AWS EC2 ARM64 via Docker Compose (Kubernetes-ready design only, no runtime); Cloudflare DNS/WAF/Workers/OpenNext/Tunnel/Queues/R2; external YugabyteDB Aeon Serverless Postgres + Prisma (compatibility gate); **Aiven Valkey Free** (replaces Upstash Redis); **Aiven Kafka Free** (noncritical, `KAFKA_ENABLED=false` until validated). Zero-cost-first; no automatic upgrades, provisioning, or spend.
- **Package manager & layout**: Use **pnpm** exclusively with one root `pnpm-lock.yaml`, centralized `private: true` and `packageManager` in root `package.json`, no nested `pnpm-workspace.yaml`. Preserve `client/` (`apps/web`) and `server/` (`apps/api`). Do not create empty placeholder directories for `worker/` or `packages/` until needed.
- **Dependency gates**: Do not install Prisma, Kafka, Valkey, RAG, or AI SDK packages until their respective compatibility gates are approved.
- **No unapproved actions**: Never deploy, provision cloud services, run production migrations, incur spend, or claim unrun tests succeeded.
