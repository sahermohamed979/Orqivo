# Grounding and AI reliability rules

> V1.8 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Close Version features are design references only, not implementation instructions.

Read chapter 22. Never claim zero hallucinations. Distinguish conversation, grounded and strict modes. Require current authorized evidence for factual knowledge tasks; abstain when missing/conflicting. Server validates source IDs/revisions, audience, receipt and deterministic facts; valid citation not proof of entailment. Verification status server-owned. Hold unsupported strict results; no autonomous retry loops or consequential action without approval. Self-report is not execution receipt. Model judge optional and never authorization. Test bilingual supported claims, abstention, forged sources, poisoning and privacy; report measured metrics only.
