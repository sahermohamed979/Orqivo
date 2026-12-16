# 18 — Official references and verification

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


Use primary docs and actual installed version behavior. Links below are implementation references, not a claim that every feature has been tested. Cloudflare and OCI limits checked against official documentation on 2026-12-11; recheck at provisioning. Other links are starting points for implementation verification.

- Pachat inspiration: https://pachat.ai/ and https://pachat.ai/install.md — do not copy proprietary code or claim compatibility without tests.
- Cloudflare Next.js: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/ — current recommended vinext path and alternatives.
- OpenNext adapter: https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/ — compatibility and deployment.
- Workers limits: https://developers.cloudflare.com/workers/platform/limits/ ; pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare Tunnel: https://developers.cloudflare.com/tunnel/ ; R2: https://developers.cloudflare.com/r2/ ; pricing: https://developers.cloudflare.com/r2/pricing/
- Oracle Always Free: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm ; account eligibility: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier.htm
- Next.js: https://nextjs.org/docs ; self-hosting: https://nextjs.org/docs/app/guides/self-hosting ; metadata: https://nextjs.org/docs/app/getting-started/metadata-and-og-images
- NestJS: https://docs.nestjs.com/ ; Fastify: https://fastify.dev/docs/latest/
- PostgreSQL: https://www.postgresql.org/docs/current/ ; Prisma: https://www.prisma.io/docs ; PgBouncer: https://www.pgbouncer.org/
- Valkey / Redis: https://valkey.io/docs/ and https://redis.io/docs/latest/ ; Socket.IO: https://socket.io/docs/v4/ ; adapter: https://socket.io/docs/v4/redis-adapter/ (Valkey-compatible mode)
- MCP: https://modelcontextprotocol.io/ ; TypeScript SDK: https://github.com/modelcontextprotocol/typescript-sdk ; A2A: https://github.com/a2aproject/A2A
- OpenClaw: https://docs.openclaw.ai/ ; Claude Code: https://code.claude.com/docs/ ; Codex: https://developers.openai.com/codex/
- TanStack Query/Virtual: https://tanstack.com/query/latest and https://tanstack.com/virtual/latest ; next-intl: https://next-intl.dev/
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/ ; API security: https://owasp.org/www-project-api-security/
- OpenTelemetry: https://opentelemetry.io/docs/ ; k6: https://grafana.com/docs/k6/latest/ ; Playwright: https://playwright.dev/ ; Vitest: https://vitest.dev/

Before coding: record exact package versions and runtime support, peer dependencies, ARM64 images, license and security advisories. Before release: verify provider trigger docs and real behavior, costs, Worker compatibility and quotas, R2 signing/CORS, tunnel limits, auth libraries and MCP authorization version. Record dated evidence in ADRs; do not cite another service's marketing as our test result.

## Profile and retrieval references
- https://github.com/pgvector/pgvector
- https://www.prisma.io/docs/postgres/database/postgres-extensions
- https://www.prisma.io/extensions/pgvector
- https://modelcontextprotocol.io/
Verify selected versions, model license, ARM64 support and multilingual quality before implementation.

## Revision 1.2 references (consulted for design; verify pinned versions at implementation)
- OWASP RAG Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html
- OWASP Memory & Context Poisoning: https://genai.owasp.org/agentic-applications-2026/asi06-memory-context-poisoning/
- OWASP Prompt Injection Prevention: https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html
- Tauri v2 Windows installer: https://v2.tauri.app/distribute/windows-installer/
- Tauri v2 updater: https://v2.tauri.app/plugin/updater/
- Tauri v2 capabilities: https://v2.tauri.app/security/capabilities/
- Windows code signing: https://v2.tauri.app/distribute/sign/windows/
These inform proposed safeguards; none establish actual project security, accuracy or compatibility.

## Revision 1.6 primary references (checked 2026-12-14)
- AWS Free Plan: https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html
- Aeon Serverless Postgres: https://docs.yugabyte.com/stable/yugabyte-cloud/serverless/
- R2 Standard: https://developers.cloudflare.com/r2/pricing/
- Queues: https://developers.cloudflare.com/queues/platform/pricing/ and https://developers.cloudflare.com/queues/configuration/pull-consumers/
- Aiven Valkey: https://aiven.io/free-valkey-database and https://aiven.io/docs/products/valkey
- Aiven Kafka: https://aiven.io/free-kafka and https://aiven.io/docs/products/kafka
- AWS Free Plan: https://aws.amazon.com/free/
- Future K3s requirements: https://docs.k3s.io/installation/requirements
- Tunnel replicas: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/deploy-tunnels/deploy-cloudflared-replicas/
- Kafka: https://kafka.apache.org/documentation/ (managed gated noncritical event stream; no self-hosted broker).
- Optional independent B2 backup: https://www.backblaze.com/cloud-storage/pricing (cost and cap verification required).
