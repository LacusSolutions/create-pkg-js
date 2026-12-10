---
name: prepare-pr
description: Prepare a create-js-pkg change for review — review the diff against the harness, update docs and exports, run every deterministic gate, and write a conventional commit and PR description. Use when a task is ready to hand off.
---

# Prepare a pull request

## Read first

- `.agents/rules/core.md`
- `.agents/rules/git.md`
- `.agents/standards/documentation.md`
- `.agents/gates/README.md`

## Steps

1. **Inspect the diff.** `git status` and `git diff`. Confirm every changed file belongs to the task and no generated output (`bin/`, coverage) or secret is staged.
2. **Check the contract.** Behavior changes have tests, error paths are covered, and the public export surface is exact.
3. **Update documentation.** README for user-visible changes, `docs/` for setup or architecture, `.agents/` and `AGENTS.md` when a convention changed.
4. **Run the gate.** `bun run gate` must pass end to end. Fix failures; do not bypass hooks.
5. **Review against the harness.** Read `.agents/rules/` and the relevant `.agents/standards/` file, then re-read the diff. Remove scope creep.
6. **Commit atomically.** Split the diff into one commit per logical change, in dependency order. Keep a behavior change with its tests; keep unrelated refactors, formatting, and docs separate. Stage explicit paths, review `git diff --cached`, and use Conventional Commits (`type(scope): subject`). Do not touch `package.json#version`, tags, or generated notes.
7. **Describe the PR.** Include a short summary, the tests run, user-visible behavior changes, and any breaking change with migration steps.

## Checklist

- `bun run gate` passes.
- Tests cover the new behavior and its errors.
- README / `docs/` / `.agents/` updated where needed.
- No generated or secret files staged.
- Commits are atomic and each one passes the gates.
- Commit messages follow the convention.
- The CLI still works on Node.js and Bun.
