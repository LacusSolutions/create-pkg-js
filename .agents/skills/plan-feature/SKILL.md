---
name: plan-feature
description: Plan a create-js-pkg feature or architectural change by writing an ADR and a spec before implementation, then keep the harness and docs aligned. Use when a request changes behavior, modules, or conventions beyond a small fix.
---

# Plan a feature

## Read first

- `.agents/context/project.md`
- `.agents/context/architecture.md`
- `.agents/rules/core.md`
- `.agents/standards/documentation.md`
- Existing files under `docs/adr/` and `docs/specs/`

## Steps

1. **Classify the change.** A small fix can go straight to implementation. A behavior, module, or convention change gets an ADR and a spec first.
2. **Write the ADR.** Create `docs/adr/NNNN-short-title.md` with status, date, context, decision, consequences, and rejected alternatives. Record one decision per file.
3. **Write the spec.** Create `docs/specs/NNNN-short-title.md` with summary, goals, non-goals, the user-facing contract, generated or changed files, error cases, and acceptance criteria.
4. **Link both ways.** The ADR links its spec; the spec links its decisions.
5. **Update the harness if conventions change.** Touch `AGENTS.md`, `.agents/`, or both in the same change.
6. **Implement against the spec.** Keep the acceptance criteria as the definition of done.
7. **Update the narrative docs.** Refresh `docs/architecture.md`, the README, and any affected harness file.
8. **Run the gate.** `bun run gate`.

## Guardrails

- Do not add a runtime dependency without an ADR.
- Do not implement behavior the spec does not describe; change the spec first.
- Do not rewrite accepted ADRs. Supersede them with a new record.
- If implementation forces a different decision, update the ADR and spec in the same change.
