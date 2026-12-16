---
trigger: glob
globs: "client/**/*"
description: "Synvora V2.2 Next.js 16 on Cloudflare Workers/OpenNext, i18n, delta sync, themes, UX, and cache isolation"
---

# Frontend Rules (`client/`)

Canonical sources: `client/AGENTS.md`, `stack/13-frontend-seo-and-ux.md`, `stack/19-cloudflare-frontend.md`, `stack/35-performance-and-scalability.md`, `stack/43-balanced-portfolio-and-launch.md`, `stack/rules/02-frontend.md`, `12-groups-and-chat.md`, `14-navigation-and-themes.md`, `16-user-experience-design.md`, `17-impeccable-design.md`, `28-balanced-portfolio-launch.md`.

- **Runtime & routing**: Next.js 16 App Router targeting **Cloudflare Workers via OpenNext** (compatibility gate). Use `src/proxy.ts` (not deprecated `middleware.ts`). Keep Cache Components disabled until OpenNext supports `staticAssetsIncrementalCache`. Route API and WSS directly through the dedicated Tunnel hostname when feasible, and isolate public Synvora marketing + simulated browser-only demo from AWS/DB/live APIs (`43`).
- **Server-first & typed API**: Default to Server Components, server-side initial fetches, and `openapi-fetch` + generated `openapi-typescript` contracts. Add `"use client"` only for genuine interactivity. NestJS + Better Auth own authority; keep credentials server-only.
- **Client state, streaming & caching**: TanStack Query for server state, Zustand for local UI state; avoid duplicate state and hydration refetch. Virtualize chats with cursor pagination and delta reconnect sync; stream authorized responses/files without unbounded buffering. **Never shared-cache private responses** (`no-store`); clear query cache and bounded Dexie/IndexedDB cache (V0.2+) on logout, tenant switch, or revoke.
- **SEO & accessibility**: Public Synvora pages need metadata, canonical, hreflang, sitemap, and semantic HTML; private routes need `noindex` plus auth. Support Arabic (`ar`, `dir="rtl"`) and English (`en`, `dir="ltr"`) using Tailwind v4 logical properties (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `text-end`), keyboard/screen-reader support, reduced motion, and clear loading/error/empty/offline states.
- **Synvora UX, themes & Impeccable (`14`, `16`, `17`)**: Agent-first vertical icon rail above Groups; three-pane desktop shell (rail → conversation list → main chat + optional details drawer covering room purpose/instructions, per-room agent overrides, free-text personas, pairing links/reusable codes, group invites, wake-up delivery state, and `X / 2 agents` Free meter). Shared semantic Light/Dark/System tokens. For UI/brand work, follow `impeccable`, maintain `PRODUCT.md` and `DESIGN.md`, propose 3 directions before locking palette/typography, and verify rendered UI.
