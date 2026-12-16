---
name: develop-tool-setup
description: Develop one composable package-tool setup (TypeScript, ESLint, Husky + lint-staged, Commitlint, React, Vue, ...) in its own session, or run the final wrap-up that integrates all tool dossiers into the CLI. Use when defining, implementing, revising, or reconciling one tool or framework feature.
---

# Develop a tool setup

This workflow runs across sessions: each session owns one tool setup, and a later wrap-up session integrates everything. Every session leaves a dossier in `docs/tooling/<slug>.md` so the next session does not depend on this conversation's context.

## Identify the mode and slug

- **Single-tool mode (default):** the user names one setup, such as ESLint, TypeScript, Husky + lint-staged, Commitlint, React, or Vue. Normalize it to a kebab-case slug (`eslint`, `typescript`, `husky-lint-staged`, `commitlint`, `react`, `vue`).
- If a request bundles independent setups, split them into separate dossiers. Record shared pieces (for example, Husky) under each dossier's relations and wrap-up handoff; factor them out during wrap-up.
- **Wrap-up mode:** the user asks to wrap up or integrate the tool setups. Follow [Wrap-up mode](#wrap-up-mode).

## Read first

- `.agents/context/project.md` and `.agents/context/architecture.md`
- `.agents/rules/core.md` and `.agents/rules/git.md`
- Relevant `.agents/standards/` files (`cli`, `dependencies`, `documentation`, `testing`, `typescript`)
- Existing ADRs and specs under `docs/adr/` and `docs/specs/`, especially any composable-feature contract
- Existing dossiers under `docs/tooling/` and any implemented feature code/templates
- The dossier template at [references/dossier-template.md](references/dossier-template.md)

## Single-tool mode

1. **Confirm scope and prior work.** Check whether `docs/tooling/<slug>.md` exists; update it instead of creating a duplicate. Note overlaps with other dossiers (`husky-lint-staged` and `commitlint` share Husky; ESLint depends on TypeScript and framework answers; React conflicts with Vue). If an existing decision must change, record why in the dossier.
2. **Check for the feature contract.** Look for an accepted spec/ADR and implementation of the composable-feature model.
   - **Design mode:** if the contract does not exist yet, complete the dossier and stop before adding runtime modules or a competing layout. Keep proposed config content in the dossier. Set status to `designed`.
   - **Implementation mode:** follow the contract's layout and contribution API. Do not invent a parallel framework.
3. **Research the tool's current setup.** Use official documentation and verify the versions you propose against the generated package's supported Node.js and Bun versions. Record the documentation links, versions, and date in the dossier. Prefer stable releases; justify any pre-release.
4. **Design the contribution.** Fill every section of the dossier template:
   - **Prompts:** declarative, namespaced by feature, skippable by flags and `--yes`, and safe for non-TTY runs. Derive values from context instead of asking questions that can contradict earlier answers.
   - **Dependencies:** feature data, not package-manager side effects. Include the package field (`dependencies`, `devDependencies`, `peerDependencies`), the range, and why. Never rely on `bun add`/`npm install` to decide what belongs in the generated `package.json`; the plan merges declarations and runs one install.
   - **Files and variants:** target paths, template sources or inline content, conditions, and rendering. Each target must resolve to exactly one winner. Use closed predicates or typed code, not an expression language or `eval`.
   - **Shared documents:** explicit contributions and merge rules for `package.json`, `.gitignore`, git hooks, lint-staged, build config, test setup, and README. Never text-patch a file owned by another feature, and state the expected conflict error.
   - **Relations and ordering:** `requires`, `conflicts`, optional implications, prompt order, and config derived from other features (for example, ESLint presets from TypeScript or framework choices).
   - **Commands and post-install:** package scripts and prepare behavior; no arbitrary shell commands from data. Cover declining install and declining Git.
   - **Edge cases and acceptance criteria:** `--yes`, flags, non-TTY, no install, no Git, module system, package-manager differences, reproducible generated output.
5. **Implement when allowed.**
   - Add only the files owned by this tool (feature module, tool templates, mirrored tests) using the contract's paths.
   - Leave shared wiring—registration, CLI flags, prompt ordering, shared-document merger changes, exports—to wrap-up. List every deferred edit in the dossier's wrap-up handoff.
   - Keep the core pure and inject I/O through existing interfaces. Do not add a runtime dependency to `create-js-pkg` to generate configuration.
   - Test prompt answers, `--yes`, conditional variants, shared-document merges and conflicts, unsafe paths, rendered output, dry-run, and representative combinations with related features.
   - Mark the dossier `implemented` only when its acceptance criteria pass; otherwise use `blocked` and record the blocker.
6. **Finish the session.** Complete open questions and the wrap-up handoff. Run `bun run gate` when files changed, and follow `.agents/rules/git.md` for any commits. Do not include unrelated pre-existing changes.

## Wrap-up mode

1. **Collect the dossiers.** Read every file under `docs/tooling/`. Resolve open questions and blockers with the user before coding.
2. **Reconcile cross-tool behavior.** Establish or update the feature contract, registry, CLI selection and prompts/flags order, shared-document merge rules, dependency-version conflicts, command ordering, and interactions (TypeScript with frameworks and ESLint, shared Husky pieces, React/Vue exclusion).
3. **Integrate.** Wire the tool features into the CLI, apply deferred shared edits from every handoff, and follow the feature spec/ADR process for any missing contract decision.
4. **Verify combinations.** Add integration tests for representative generated projects, including dry-run, `--yes`, non-TTY, and declined install/Git. Check generated projects work on both Node.js and Bun where applicable.
5. **Close out.** Update the README, docs, architecture map, and harness if conventions changed. Mark dossiers `implemented`. Run `bun run gate`; use `prepare-pr` for the handoff.

## Guardrails

- One session owns one setup unless the user explicitly treats coupled options as one feature.
- Keep tool-owned work isolated; shared edits wait for wrap-up.
- Do not duplicate configuration across files when a structured shared-document contribution can merge it.
- Do not let the package manager own composition or write dependencies incrementally.
- Do not add a condition/path DSL, evaluate user strings as code, or run arbitrary manifest commands.
- Do not change an accepted ADR without superseding it, and never edit `package.json#version` or release artifacts.
