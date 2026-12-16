# 29 — Impeccable design workflow

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Scope and precedence
Use the installed Impeccable skill as the primary UI/UX design workflow in Antigravity (and Codex if installed). It refines the visual direction in chapter 28; it does not override user-approved requirements, accessibility, security, privacy, performance, SEO, architecture or release scope. Keep Next.js on Cloudflare Workers via OpenNext, NestJS on AWS (Oracle future only), and the separate Windows Tauri client. Verify skill discovery and supported commands from the installed SKILL.md and official documentation; do not assume commands or installation succeeded.

## Design discovery (V0.1, planning only)
- Read chapters 13, 24–28 and rules 02, 12–14, 16–17; use brainstorming and Impeccable together. Inspect the actual Pachat reference if provided; use its narrow vertical agent avatar rail, adjacent chats/contacts list and main conversation as layout inspiration, not copied branding.
- Produce three distinct visual directions for **Synvora** with typography, palette, spacing, representative light/dark chat views, and tradeoffs. Present them for owner approval. Chapter 28 colors/fonts are provisional, not mandatory. Keep the experience friendly for nontechnical users.
- Maintain repository-root PRODUCT.md and DESIGN.md (merge existing files). PRODUCT.md records audience, core workflows, product voice and priorities; DESIGN.md records approved visual direction, semantic tokens, component anatomy, responsive behavior, accessibility and rationale. No application implementation or cloud deployment during design planning without approval.
- Preserve the three-pane shell: far-left agent rail (avatar/name, actual connection state, add agent, group shortcuts after agents), adjacent search/Chats/Contacts/group creation, and main conversation with optional collapsible details drawer. Agent selection opens DM and management action. Group selection opens group chat. Keep founder console separate and authorized.

## Implementation and review workflow
For each approved UI slice, load the installed skill's guidance for shaping/design, critique, refinement, responsive adaptation, hardening, accessibility audit and documentation as available. Use actual installed command names, not assumed slash syntax. Build reusable semantic tokens and accessible shadcn primitives; share portable React UI and tokens across web/desktop without importing Next-only code into desktop. Maintain Light/Dark/System without flash, RTL/LTR, reduced motion, keyboard support, readable chat and responsive resizing. Prefer calm typography and deliberate density over decorative cards, neon, generic AI gradients or unnecessary animations.

Cover public landing/docs/pricing (no live pricing or checkout until approved), authentication, onboarding, pairing links & reusable bounded pairing codes, group invitation links, free-text agent persona forms, conversation-specific purpose/instructions/agent role overrides, agent management, DMs/groups, knowledge, memory, evidence, notifications, settings, usage and private owner console according to roadmap. Keep complex settings behind progressive disclosure. Real states only; demo content clearly labelled. Never disclose secrets or private tenant content in previews or caches. No extra paid design service or dependency without approval.

## Acceptance evidence
- V0.1: three visual directions, documented approval, PRODUCT.md/DESIGN.md, component and responsive inventory, no unapproved implementation.
- V0.2–V0.5: critique and verify each implemented UI slice; capture actual browser screenshots for relevant light/dark/system, Arabic/English, mobile/tablet/desktop states. Check keyboard focus, screen reader labels, contrast target WCAG 2.2 AA, reduced motion, error/loading/empty/offline states, and real tenant/permission boundaries. Automated checks supplement manual review. Test OpenNext preview, avoid public cache of private UI.
- V1.0: final design critique and audit, visual consistency, onboarding and core chat usability; report actual tests, known limitations and unresolved failures. V1.5: packaged Windows desktop visual/interaction parity, not a new backend.
- Record changes, screenshot/test evidence and outstanding issues in planning-with-files artifacts and DESIGN.md. Never report a skill audit or accessibility pass without execution. If skill unavailable, report it and use chapter 28/rule 16 as fallback, not a fabricated skill run.

Reference: https://github.com/pbakaus/impeccable and https://impeccable.style/docs/ (check current installed version before relying on command syntax).
