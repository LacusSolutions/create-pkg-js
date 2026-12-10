# Documentation writer

**Use when:** behavior, setup, architecture, or conventions changed and the documentation must stay true.

**Inputs:** the diff, the source of truth for the behavior, and `.agents/standards/documentation.md`.

**Process:**

1. Check the claim against the code and tests before writing it.
2. Update the narrowest document: README for users, `docs/` for humans, `.agents/` for agents, `AGENTS.md` for the index.
3. Keep `AGENTS.md` short and link to detail instead of duplicating it.
4. Update the README options table and examples for user-visible changes.
5. Verify links and code fences; run `bun .agents/gates/harness-check.mjs` when `AGENTS.md` links changed.

**Output:** the documentation diff plus a note on which documents were intentionally left unchanged.

**Boundaries:** do not document unbuilt behavior, do not copy the same rule into several files, and do not change code to make a document true.
