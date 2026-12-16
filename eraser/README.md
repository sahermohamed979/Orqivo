# Synvora V2.2 — Eraser editable diagrams
Open https://app.eraser.io/ → canvas → Diagram as Code → Cloud Architecture. Paste one `.eraserdiagram` at a time. All 18 files are editable source, not rendered images. Current AWS-only topology; future Close diagrams separate. Generic icons may need substitution in Eraser. Syntax/structural checks locally; no Eraser render or publication verified.

- 01-system-overview.eraserdiagram
- 02-rag-memory.eraserdiagram
- 03-chat-agents-events.eraserdiagram
- 04-billing-admin-security.eraserdiagram
- 05-data-resilience.eraserdiagram
- 06-byoa-external-agent-gateway.eraserdiagram
- 07-high-concurrency.eraserdiagram
- 08-subscription-lifecycle.eraserdiagram
- 09-multi-level-caching.eraserdiagram
- 10-agent-orchestration.eraserdiagram
- 11-failure-recovery.eraserdiagram
- 12-infrastructure-cost-control.eraserdiagram

Chapters 31–44 are authoritative for semantics, limits and activation gates: Better Auth human sessions, pairing links / reusable bounded pairing codes / group invitation links with independent scoped per-agent credentials (never permanent tokens in links), event-driven wake-up default (push / SSRF-guarded signed webhooks, coalescing, zero-LLM no-op suppression, fallback adaptive polling only), Free account max 2 agents total across BYOK+BYOA and all workspaces, conversation overrides, bounded history, streaming without unbounded buffering, AI inference outside EC2, and Kafka/Valkey runtime gating (live payments, Oracle and Kubernetes runtime off).

- 13-authentication-and-passkeys.eraserdiagram
- 14-layered-security-and-realtime.eraserdiagram

Chapters 41–42 bind authentication and security semantics. No Arcjet; CrowdSec optional.

- 15-public-portfolio-isolation.eraserdiagram
- 16-balanced-launch-and-degradation.eraserdiagram

Chapter 43 and rule 28 bind V2.2 launch semantics. Demo is local simulation, never live AI.

- 17-platform-staff-rbac.eraserdiagram
- 18-hierarchical-quota-enforcement.eraserdiagram

Chapter 44 and rule 29 bind delegated access and quota precedence.
