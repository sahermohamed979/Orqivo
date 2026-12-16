# 19 — Cloudflare frontend and AWS origin

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Accepted topology
Next.js frontend on Cloudflare Workers (not static Pages), via `@opennextjs/cloudflare` and Wrangler. Backend NestJS/Fastify, Socket.IO, MCP and worker on AWS EC2; external YugabyteDB Aeon, Aiven Valkey, Cloudflare Queues and R2. Cloudflare Tunnel (`cloudflared`) establishes outbound connectivity from AWS, with private Traefik/API origin. R2 private bucket preferred for attachments through backend S3 adapter. Keep domain logic and durable data on portable backend; no mandatory D1/Durable Objects/KV for business state. R2 and optional adapter cache use separate credentials/buckets.

## Routing and security
| Origin | Traffic | Handling |
|---|---|---|
| app.example.com | Public pages, assets, dashboard, auth | Next.js Worker |
| app.example.com/api/v1/* | Browser authenticated HTTP | Narrow same-origin proxy to fixed API origin; forward only allowlisted headers, method/path/body; preserve safe Set-Cookie, status and no-store |
| api.example.com/api/v1/* | External agent REST, server-side web calls | Tunnel -> AWS API; scoped bearer or forwarded human session for explicit routes |
| api.example.com/socket.io/* | Browser realtime | Tunnel -> Socket.IO; short-lived one-use ticket in auth payload, Origin allowlist, no query secret |
| api.example.com/mcp | Remote MCP | Tunnel -> MCP adapter, OAuth as required |
| R2 S3 endpoint | Signed upload/download | Private bucket, short-lived signed capability; exact app origin CORS |

Host-only Secure HttpOnly SameSite session cookie issued to app origin through proxy (strip incompatible Domain, use correct Path, preserve multiple Set-Cookie). Human browser cannot read token; server renders using explicitly forwarded session cookie. API validates session and CSRF/Origin for mutations; proxy must not fabricate authorization from client headers. Use fixed destination, not arbitrary URL proxy; reject cross-host redirects and untrusted forwarded headers. If using service authentication, store Worker secret in bindings; still validate end-user identity. Prefer direct Tunnel API for compatible browser calls only after validating separate origin-bound short-lived scoped tickets/session flow, CSRF and CORS; keep the same-origin proxy for cookie-auth routes until that gate passes. External agents do not traverse Next.js Worker; public API hostname is reachable but protected by API auth and Cloudflare policies. CORS deny by default, allow exact origin only where required; Socket.IO Origin is separate from CORS and cannot be sole auth. Never place Cloudflare Access interactive login in front of public agent API unless compatible service auth is intentionally configured. Admin routes separate, restricted. Tunnel prevents direct public origin ingress; secure SSH separately; no database or Aiven Valkey exposure. Validate upgrade, reconnect, SSE/streaming without unbounded buffering, and timeouts end to end.

## Deployment compatibility gate
Cloudflare docs currently recommend vinext for new applications but document OpenNext. Use OpenNext first because user chose actual Next.js; vinext is a separate implementation and not silently substituted. In V0.1 lock tested versions of next/react/OpenNext/Wrangler, compatibility date and required flags (e.g. nodejs_compat per adapter docs). Run adapter build, local Worker preview and staging deployment; `next dev` alone is insufficient. Verify RSC, metadata, locale routing, cookies, Server Actions, redirects, streaming without unbounded buffering, route handlers, assets, image optimization, ISR and any Cache Components usage. Avoid unsupported Node APIs, native modules, long-running tasks and local filesystem writes in Worker. If feature unsupported, replace feature with compatible implementation or document explicit decision on paid plan/Node fallback. Keep Node backend deployment portable. Do not claim compatibility without evidence.

## Cache policy
Public versioned assets immutable; public anonymous marketing routes can use adapter-supported caching with explicit invalidation. R2/KV cache only if adapter requires and pricing reviewed. No shared cache for session/auth, private dashboard, API, MCP, signed file responses or websocket. Mark private responses `Cache-Control: private, no-store`; Cloudflare cache rules bypass private routes and auth/cookie-bearing responses. Do not use Cache Everything globally. Test two users and tenants at same URL; verify no cached Set-Cookie, HTML or RSC leak. SSR worker may be CPU constrained; move costly work to API and prerender public content. No automatic fallback to static export for private app.

## CI/CD
Independent frontend and backend pipelines in same monorepo. Web: frozen install, unit/typecheck, adapter build, preview integration, deploy staging Worker with separate secrets/bindings, SEO and auth/cache tests, promote pinned release. Backend: ARM64 image and Compose deployment (chapter 08). API contracts backward compatible during independent rollout; support previous frontend while backend migrates. Store environment-specific Worker API origin, no secrets in NEXT_PUBLIC; configure Cloudflare DNS, custom domain, Tunnel token and scoped CI deployment token outside Git. Document rollbacks for Worker version and backend image/schema. No actual credentials in templates.

## Cost and capacity
Official Workers Free limit currently 100,000 requests/day per account; CPU, memory, bundle, subrequest and other limits also apply. Static assets served without Worker invocation may not count in the same way; measure actual route usage. R2 Standard free allowance is limited (currently 10 GB-month storage, 1M Class A and 10M Class B operations/month per account); review activation/billing and other charges. AWS baseline chapter 08. Set quotas and alert before exhaustion; Cloudflare CDN does not make dynamic backend calls free/unlimited. Recheck docs at deployment. No guaranteed free uptime or load capacity. Backend scaling independent of frontend; single compute node remains SPOF until funded HA.

Sources: chapter 18; Cloudflare OpenNext, Next.js, Workers limits/pricing, Tunnel and R2 pricing official documentation.

## Product extensions
Founder console authenticated dynamic route, never shared-cache or sitemap; optionally separate protected hostname with independent backend checks. Group/chat UI includes memory and evidence displays, all private. Desktop is bundled separate Tauri client and would connect to the same API through approved Cloudflare ingress; no Next.js switch and no extra Worker per agent/device.
