# 26 — Agent-first icon rail, groups and themes

> V1.9 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–40 define current scope.


## Approved UX direction
Public SaaS, private-by-default workspaces. Pachat-inspired vertical icon navigation (not copied branding/assets); WhatsApp-inspired conversation behavior. Within the selected workspace, the persistent rail shows Agents first, then Groups, in separate labelled sections; each section has an authorized add/create affordance. Settings/account and workspace switcher remain discoverable. The platform-owner console is separate and never a normal user tab. This chapter supersedes earlier generic chat-list-first navigation descriptions; group chat features remain unchanged.

## Desktop and wide web layout
- Narrow rail (proposed 64–76 CSS px), scrollable if needed; avatar/icon, accessible name/tooltip, selected state, unread marker and connection state with text alternative. Agents before groups in visual and keyboard order; do not use color alone. Per-section reorder preference and optional collapse/expand; stable selection and deep links. No cross-workspace badges or previews.
- Agent selection opens that agent's direct conversation by default and its identity/header; an authorized details panel or dedicated settings route gives Profile, Knowledge/RAG, Memory, Reliability, Permissions, Connection, Automation and Activity. Authorized controls: edit, pause/resume, revoke connection, remove (confirmation); distinguish platform pause from external provider shutdown. View-only users see only permitted data.
- Group selection opens the central timeline/composer; optional chat list/search and group info/member panel adapt to width. Create group and select existing authorized agents/humans, edit memberships without automatically granting knowledge access. Group icon/avatar and unread count; replies/mentions follow chapter 24.
- Rail has virtualized or bounded/paginated items as needed; accessible keyboard selection and focus restoration; no hover-only essential controls. For narrow screens use drawer/list with Agents then Groups; do not squeeze composer or hide create actions. Preserve logical CSS and intentional RTL mirroring; keyboard order follows logical reading order.

## Light / Dark / System
Default System for first visit; explicit Light or Dark overrides OS preference; follow OS changes only in System. Semantic color tokens in shared UI package (background, foreground, muted, surface, border, primary, danger, focus, chat bubble, agent status, evidence labels). Use Tailwind v4 and shadcn/ui CSS variables; no duplicated component trees or hardcoded color themes. Target WCAG 2.2 AA contrast, visible focus, reduced motion, high-contrast testing. User theme preference may sync across devices, while allowing device override; system scheme is device-local. No secrets in preference storage.

Next.js: resolve theme using a small validated nonsecret cookie or safe pre-paint theme initialization; CSS prefers-color-scheme fallback. Prevent flash and hydration mismatch without broadly suppressing hydration errors. Public SSR/ISR remains shared-cache safe: do not vary cached HTML by individual theme cookie; prefer CSS/client initialization on public cached routes. Authenticated pages remain no-store. Desktop uses the same tokens and device preferences, with WebView/native window theme coordinated where supported. Test OpenNext preview, keyboard, light/dark screenshots, RTL, mobile drawer and desktop later.

## Delivery
V0.1 design tokens and shell decisions only; V0.2 authorized navigation/agent profile preferences; V0.3 icon rail, group and DM flows; V1.0 polished responsive shell and theme QA; V1.5 desktop parity. No provider logos unless permitted. No unverified connection status. Acceptance: correct agent-first order, isolation on switch, role-gated actions including direct API, accessible keyboard/mobile/RTL, all themes including refresh and OS change, no private cache leakage, no theme flash in tested supported environments.

## Three-pane refinement
Chapter 28 is canonical for the proposed rail + Chats/Contacts pane + conversation structure; the secondary pane lists all conversations, not just groups. Agent and group details open on demand. Preserve agent-first order and all theme/privacy rules.
