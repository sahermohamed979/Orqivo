# 16 — Friendly, accessible product UI

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


Read chapter 28 and chapters 13, 24, 26 before UI work. Keep the three-pane shell: agent-first rail, conversation list, main chat, optional details drawer. Preserve existing permissions and version scope. Use shared semantic theme tokens and shadcn primitives; no arbitrary colors, duplicated themes or copied third-party branding. Prefer plain-language labels, progressive disclosure, clear empty/loading/error/offline states, and restrained visual density. Do not clutter the chat with administration panels. Support Light/Dark/System, keyboard and screen readers, RTL/LTR, responsive layout and reduced motion. Never invent presence, successful integration, delivery, billing, or evidence status. Use verified data and distinguish demo content. Confirm destructive actions and preserve drafts when safe. Do not expose private content in public HTML, logs or caches. Test visual and interaction states across widths/themes/locales; automated accessibility checks do not replace manual review. Obtain approval for brand/palette and major layout changes; do not silently change infrastructure or implement later releases.

## Revision 1.5 design integration
Use rule 17 and chapter 29 for Impeccable design discovery and review; provisional brand choices require approval.
