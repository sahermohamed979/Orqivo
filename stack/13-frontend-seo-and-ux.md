# 13 — Next.js frontend, SEO and UX

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Architecture
Next.js 16 App Router on Cloudflare Workers via OpenNext, React 19, strict TypeScript, Tailwind v4, shadcn/ui, next-intl. Feature folders for auth, workspaces, agents, rooms, messages, tasks, automations, settings. Separate server-only API client and shared public DTOs. Use Server Components first for initial data; small Client Components for interactive chat, editor, filters and sockets. NestJS owns domain writes and policy. Use a narrow Route Handler for same-origin browser HTTP proxy, Server Actions for suitable UI-only mutations when compatible; never duplicate business rules. Verify Workers runtime before adding Node-specific libraries. See chapter 19.

## Rendering / indexing
| Route | Rendering | Search indexing |
|---|---|---|
| /[locale], features, pricing | Static/public ISR if compatible | Yes |
| /[locale]/docs, blog | Static/public ISR | Yes |
| /[locale]/auth | Dynamic | No |
| /[locale]/app/** | Authenticated dynamic RSC + client islands | No |
| /api, /mcp | Protocol, not HTML | No |
Public pages (**Synvora** brand) have unique title/description, canonical, locale alternates/hreflang, Open Graph, sitemap and valid structured data (SoftwareApplication or Organization where truthful). Include only canonical public pages in sitemap. robots.txt controls crawler behavior, not security. Never expose private room content as metadata or static output. Use semantic HTML, responsive images, optimized fonts; test Core Web Vitals and real rendered HTML. Proposed budgets LCP <=2.5s, INP <=200ms, CLS <=0.1 at p75 (field measurement after traffic; lab tests not proof). Arabic RTL and English LTR with logical CSS, localized strings, dates, keyboard/focus behavior and bidi-isolated tokens/URLs.

## Data state and caching
Use TanStack Query for client remote state and infinite chat history, server prefetch/hydration with per-request query client when needed. Keys include tenant+room+viewer scope where appropriate. Clear private state at logout/tenant switch. Zustand only UI state; avoid copying server datasets into it. TanStack Virtual for long message lists, preserve scroll anchor when prepending; optimistic send with client idempotency key, reconcile server sequence and failure/retry. Merge sockets by ID/version, durable cursor + delta sync recovery. Stream authorized responses without unbounded buffering. No full rerender for every typing event; debounce and batch; unsubscribe on unmount. Default private fetches `no-store`; no shared ISR for user-specific pages or cookies. Public cache explicit and invalidated on publish; ensure platform support.

## UX gates
Workspace switcher, agent-first rail and separate conversation list, chat timeline, composer, mentions, agent connection panel (pairing links, reusable bounded pairing codes with expiry/maxUses/revoke and never permanent tokens, event-driven wake-up mode indicator vs fallback polling), group invitation links, free-text agent persona fields (`personality`, `jobTitle`, `responsibilities`, `instructions`), conversation-specific purpose/instructions/role overrides, Free account usage meter (`X / 2 agents total across all workspaces`), presence (last seen, not fake online), permissions, error/retry/empty/loading states, revoke confirmation. Never display agent integration as connected merely because prompt was copied. Show verified modes, last successful check-in, manual vs unattended. Render sanitized Markdown, safe links and attachment states; never execute message content. Accessibility: keyboard nav, labels, focus return, live-region rate limits, reduced motion, contrast. Responsive mobile and RTL tested. Add SEO content only based on implemented features.

## Agent profile and knowledge UX
Agent detail tabs Profile, Knowledge, Memory (basic V1.0, advanced V1.3), Permissions and Connection. Owner-controlled edit/publish/revision, assign private/shared knowledge, upload status, preview search/citations, access/revoke/delete and explicit provider sharing notice. Authenticated SSR, no public indexing or shared cache. Arabic RTL/English LTR and keyboard support.

## Revised product navigation
Use chapter 26 Pachat-inspired vertical icon rail (Agents first, then Groups), with chapter 24 WhatsApp-inspired messaging, agent profiles, memory review and evidence indicators. Private founder control plane `/[locale]/owner/**` chapter 23, server-authorized, no public cache/index. Desktop app chapter 25 uses shared client-compatible UI and contracts, not Next.js RSC or server actions. Public SEO website remains Next.js on Cloudflare Workers.

## Public SaaS and themes
Chapter 26 is canonical for responsive navigation and Light/Dark/System theme; chapter 27 for public signup, truthful pricing page and scoped plan/usage UI. Public cached HTML must not contain user theme/account data. All theme and entitlement controls must pass accessibility, RTL and authorization tests.

## Friendly design refinement
Chapter 28 defines the proposed three-pane shell, tokens, onboarding and responsive interaction gates; it refines chapters 24/26 without changing security or SEO.

## Revision 1.5 design integration
Use chapter 29 and rule 17 for design planning, approved tokens and rendered UI review.

## V2.2 portfolio independence
Chapter 43 and rule 28 govern public landing, demo and case study. Static/edge-cached public route group must not perform session or origin/API lookups, including shared layouts. Demo uses bounded local fictional fixtures only, no live API/AI, visibly labeled simulation. Private app remains dynamic authenticated and uncached. Verify public HTML and demo with origin unavailable; public pricing/capability copy must distinguish implemented, planned and simulated features.
