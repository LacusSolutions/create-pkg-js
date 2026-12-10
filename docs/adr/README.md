# Architecture decision records

ADRs capture decisions that shape the codebase and are expensive to reverse. Each record states the context, the decision, the consequences, and the alternatives that were rejected.

## Process

- Create one record per decision, numbered sequentially: `NNNN-short-title.md`.
- Set a status: `Proposed`, `Accepted`, `Superseded by NNNN`, or `Rejected`.
- Link the spec that the decision supports.
- Update `docs/architecture.md` after the decision is implemented.
- Do not rewrite accepted history. Supersede it with a new record.

Feature behavior lives in [`docs/specs/`](../specs/). Decisions live here.
