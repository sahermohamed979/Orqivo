# Frontend / Next.js / SEO rules

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.

- Next.js App Router on Cloudflare Workers via OpenNext. Verify adapter runtime support and preview; do not substitute frameworks or use unsupported Node features.
- Server Components and server-side initial fetch first; client only when genuinely interactive. Keep credentials server-only; Nest owns domain logic. Narrow proxy Route Handlers only when needed, Server Actions when appropriate and supported.
- TanStack Query for server state, Zustand for UI state; avoid duplicate state and hydration refetch. Virtualize chat, cursor pagination + delta sync, streaming without unbounded buffering, optimistic update with dedup and reconnect sync.
- Private data never shared-cached; explicit no-store, clear query cache on logout/switch. Public **Synvora** SEO metadata, canonical, hreflang, sitemap, semantic HTML; private routes noindex plus auth.
- Responsive accessible Arabic/English, RTL/LTR, loading/error/empty states, sanitized Markdown. Test browser auth, socket and cache isolation.

- Chapter 26: Agents first then Groups in icon rail; Light/Dark/System semantic tokens, responsive accessible navigation. Public signup and scoped plan usage follow chapter 27.
