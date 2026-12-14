---
trigger: glob
globs: "client/**/*"
description: "Frontend Next.js 16 on Cloudflare Workers/OpenNext, i18n, themes, UX, and cache isolation"
---

# Frontend Rules (`client/`)

Canonical sources: `client/AGENTS.md`, `stack/13-frontend-seo-and-ux.md`, `stack/19-cloudflare-frontend.md`, `stack/35-performance-and-scalability.md`, `stack/rules/02-frontend.md`, `12-groups-and-chat.md`, `14-navigation-and-themes.md`, `16-user-experience-design.md`, `17-impeccable-design.md`.

- **Runtime & routing**: Next.js 16 App Router targeting **Cloudflare Workers via OpenNext** (compatibility gate before production). Use `src/proxy.ts` (not deprecated `middleware.ts`). Route API and WSS directly through the dedicated Tunnel hostname when feasible so requests do not incur Worker invocations unnecessarily.
- **Server-first**: Default to Server Components and server-side initial fetches. Add `"use client"` only for genuine interactivity. NestJS owns business rules; keep credentials server-only.
- **Client state & caching**: TanStack Query for server state, Zustand for local UI state; avoid duplicate state and hydration refetch. Virtualize chats with cursor pagination and reconnect sync. **Never shared-cache private responses** (`no-store`); clear query cache and bounded Dexie/IndexedDB cache (V0.2+) on logout, tenant switch, or revoke.
- **SEO & accessibility**: Public pages need metadata, canonical, hreflang, sitemap, and semantic HTML; private routes need `noindex` plus auth. Support Arabic (`ar`, `dir="rtl"`) and English (`en`, `dir="ltr"`) using Tailwind v4 logical properties (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `text-end`), keyboard/screen-reader support, reduced motion, and clear loading/error/empty/offline states.
- **Navigation, themes & Impeccable (`14`, `16`, `17`)**: Agent-first vertical icon rail above Groups; three-pane desktop shell (rail → conversation list → main chat + optional details drawer). Shared semantic Light/Dark/System tokens. For UI/brand work, follow the `impeccable` skill workflow, maintain root `PRODUCT.md` and `DESIGN.md`, propose 3 directions before locking brand choices, and verify rendered UI. No copied third-party branding or fake status/presence.
