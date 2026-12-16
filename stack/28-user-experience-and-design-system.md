# 28 — Friendly user experience and design system

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Product direction
A welcoming, calm, modern communication app (**Synvora**) for non-technical users. Keep the Pachat-inspired three-column structure and WhatsApp-inspired conversations without copying brand assets. Prefer clarity over decorative complexity. The product name is **Synvora**; logo and final brand palette remain provisional pending Impeccable approval. Preserve Next.js/OpenNext, NestJS, existing security and version boundaries.

## App shell
- Wide desktop: 72px agent-first navigation rail; 280–320px resizable Chats/Contacts pane; flexible conversation area. Optional details drawer opens only when requested (agent or group settings, knowledge, memory, members). Never show all controls permanently above messages.
- Rail: account/workspace at top, personal agent avatars stacked vertically with real connection status and accessible text, Add Agent, then optional group shortcuts and Create Group; preferences at bottom. The adjacent pane lists all conversations (groups and DMs), with search, Chats/Contacts tabs, unread counts, and a prominent Create Group button. Remember selected chat and pane width per device without storing secrets. Virtualize long lists.
- Agent click opens its DM and a clear Manage Agent action; group click opens its group. Group header shows name, authorized member count, and Messages / Knowledge tabs. Knowledge and memory surfaces must enforce separate grants. No owner-console entry in ordinary user UI.
- Responsive: tablet collapses the rail into a drawer where needed; mobile uses a full-width conversation list and conversation screen with back navigation, no horizontal overflow, safe-area aware composer and keyboard support. Preserve route selection on resize; adapt logical RTL layout and isolate mixed-script names/URLs.

## Proposed visual tokens (light / dark)
Use semantic Tailwind v4/shadcn CSS variables, not literal colors in feature components. Validate final combinations in actual UI, including disabled, hover, focus, status, and selected states. These colors are a starting proposal, not a certified WCAG result.

| Semantic token | Light | Dark |
|---|---|---|
| Canvas | #F7F8FA | #111318 |
| Surface | #FFFFFF | #191C23 |
| Secondary surface | #EEF1F5 | #242933 |
| Foreground | #202632 | #F0F2F6 |
| Muted foreground | #596575 | #A9B2C1 |
| Border | #DCE1E8 | #39414D |
| Primary action background | #176B58 | #68D4B0 |
| Primary action foreground | #FFFFFF | #102C24 |
| Own message surface | #E3F4EE | #203D35 |
| Focus | #146E9A | #80CBF5 |

Use a restrained teal accent, neutral backgrounds, consistent status tokens with icons/text, and user-uploaded agent avatars with initials fallback. No rainbow gradients, excessive glass effects, animated status dots, or decorative cards in core messaging. Typography: proposed Inter and Noto Sans Arabic (verify licensing and self-hosted font performance), 14–16px message text with comfortable line height; accessible scaling and zoom. Use a 4px spacing grid, 8–14px corner radii, restrained shadows, Lucide icons with accessible labels, 40–44px touch targets (prefer >=44px). Respect reduced motion. Shared tokens for web and Tauri; support Light/Dark/System, avoid initial flash, preserve private caching constraints in chapters 19/26.

## Friendly first-run and everyday flows
- Welcome after signup: create or join workspace; add agent; create group; start conversation. Steps are skippable where safe, returnable, and use simple labels. Offer an explicitly labelled sample/demo if implemented, never fabricated connected agents. Do not force a technical configuration screen first.
- Connect Agent: user-defined free-text name, avatar, job title, personality, responsibilities and instructions; choose internal BYOK or external BYOA (Pachat-inspired pairing links, reusable bounded pairing codes with expiry/maxUses/revoke — never embedding permanent tokens — or MCP integration), clear copyable setup instructions, verify real handshake, then optionally add knowledge and memory. Show honest status: event-driven wake-up (push / signed webhook) default vs bounded adaptive fallback polling vs needs action, and how to disconnect. Show retry and troubleshooting. Do not ask for credentials in chat.
- Create Group: name/image, **conversation-specific purpose and instructions**, choose existing authorized people and agents with optional **per-conversation agent role overrides**, generate bounded/revocable **group invitation links** (never containing permanent tokens), review membership, create; no automatic knowledge grants. Empty groups show an invite/add-agent action.
- Chat: clear sender/avatar, time, replies, mentions, readable Markdown/code, attachments, delivery state, edit/retry if permitted, source links and expandable evidence details. Keep composer anchored; preserve scroll when older messages load; jump to latest/unread. Use visible error and pending states rather than silently losing messages. Keyboard shortcuts must be discoverable and not interfere with RTL/IME input.
- Manage Agent: Overview, Profile & Persona (`personality`, `jobTitle`, `responsibilities`, `instructions`), Knowledge, Memory, Permissions, Connection (reusable bounded pairing codes & wake-up webhook config), Automation, Activity. Progressive disclosure for advanced controls; show real status and last verified activity. Plain-language labels plus explanations for RAG and MCP. Destructive actions require confirmation; accessible status and clear recovery paths.
- Billing: Free plan first; usage shown with units and plain explanations; no dark patterns, fabricated scarcity, surprise charges, or premature payment UI. Founder console remains separate.

## Implementation and review gates
V0.1: approved design tokens, responsive shell wireframe, UI inventory and interaction plan only. V0.2: auth, onboarding and profile forms. V0.3: actual shell and chat. V0.4–V0.5: connection/knowledge/memory/grounding UX according to scope. V1.0: end-to-end polish. V1.5: desktop parity. No future features implemented early.

Acceptance: capture light/dark/system and Arabic/English screenshots at 360, 768, 1280 and 1440 CSS px; verify no overflow and usable composer; real keyboard navigation, focus restoration, accessible names, contrast target WCAG 2.2 AA, reduced motion, empty/loading/error/offline states, tenant switching and deep links; no fake status or private data exposure. Playwright visual snapshots for stable components plus real interaction tests; automated accessibility checks plus manual testing. Validate OpenNext runtime. Review the three-pane shell and palette with the product owner before expanding implementation. No claim of implementation or testing from this specification.

## Revision 1.5 design integration
Final visual direction is selected via chapter 29 and rule 17; the palette above is provisional.
