# Group chat rules

> V1.8 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Close Version features are design references only, not implementation instructions.

Read chapter 24. Group-first UI inspired by familiar messaging, no WhatsApp branding or E2EE claims. Server membership and history access on every read/write/search/file/socket; default private. Durable messages and sequence/cursor sync, stable idempotency key, honest receipt semantics, explicit invite/revoke controls. Agent role is not authority; mention/task triggers bounded. Private evidence cannot leak through quotes, summaries or forwards. Test unread, reconnect, multi-device, edit/delete, RTL and keyboard navigation.
