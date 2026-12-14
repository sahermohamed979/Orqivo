# Founder-only control plane rules

> V1.8 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Close Version features are design references only, not implementation instructions.

Read chapter 23. Single verified platform founder initially; separate from tenant owner and agents. Controlled bootstrap, MFA, recent reauthentication, server checks for every platform API, no role promotion from public signup. No private content access by default, no tokens in dashboard. No shared cache, no indexing. Audit all privileged changes, require reason/confirmation for destructive actions; bounded aggregate queries. Test all forbidden actors and direct endpoint access; recovery is audited. No new staff or paid services without approval.

- Public SaaS does not change founder-only access. Manage versioned plans and quota overrides with audit; financial actions future V1.6 require approval and fresh auth; no default private content access.
