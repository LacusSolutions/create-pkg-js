---
name: develop-tool-setup
description: Develop one composable package-tool setup (TypeScript, ESLint, Husky + lint-staged, Commitlint, React, Vue, ...) in its own session, or run the final wrap-up that integrates all tool dossiers into the CLI. Use when defining, implementing, revising, or reconciling one tool or framework feature.
---

# Develop a tool setup

This workflow runs across sessions: each session owns one tool setup, and a later wrap-up session integrates everything. Every session leaves a dossier in `docs/tooling/<slug>.md` so the next session does not depend on this conversation's context.

## Identify the mode and slug

- **Single-tool mode (default):** the user names one setup, such as ESLint, TypeScript, Husky + lint-staged, Commitlint, React, Vue, a test framework, or a release/versioning tool. Normalize it to a kebab-case slug (`eslint`, `typescript`, `husky-lint-staged`, `commitlint`, `react`, `vue`, `vitest`, `semantic-release`).
- If a request bundles independent setups, split them into separate dossiers. Record shared pieces (for example, Husky) under each dossier's relations and wrap-up handoff; factor them out during wrap-up.
- **Wrap-up mode:** the user asks to wrap up or integrate the tool setups. Follow [Wrap-up mode](#wrap-up-mode).

## Read first

- `.agents/context/project.md` and `.agents/context/architecture.md`
- `.agents/rules/core.md` and `.agents/rules/git.md`
- Relevant `.agents/standards/` files (`cli`, `dependencies`, `documentation`, `testing`, `typescript`)
- Existing ADRs and specs under `docs/adr/` and `docs/specs/`, especially any composable-feature contract
- Existing dossiers under `docs/tooling/` and any implemented feature code/templates
- The dossier template at [references/dossier-template.md](references/dossier-template.md)

## Selection model already decided

- Options are grouped into **categories** (macro-settings) that select mutually exclusive members. A feature belongs to at most one exclusive category; composable add-ons (for example, lint-staged or commitlint) have no category and use explicit requirements instead.
- A category can be `required` or `optional`, and can be nested under a parent group or category for organization and prompt order. Child activation requires parent activation. Nesting does **not** express a functional dependency; neither does category membership.
- When a category is active, one member auto-selects with no extra question, multiple members show one single-select prompt, and zero members is an error. Singleton auto-selection applies only after the category itself is active. Feature follow-up prompts still run after selection.
- Requirements reference specific features or capabilities (`requires: ['husky']`, `requires: ['git']`), never a category, so adding another category member cannot accidentally satisfy a dependency. Selecting a feature with an optional prerequisite either auto-enables that prerequisite or rejects the selection with a clear error; wrap-up chooses one policy and applies it consistently.
- Categories need deterministic defaults for `--yes` and non-TTY runs, including context-derived defaults (for example, a test runner default derived from the package manager), and a CLI flag mapping.

Known categories and constraints:

- **Type safety:** optional singleton, currently TypeScript.
- **Linting:** optional singleton, currently ESLint; a future member such as Biome joins the category and automatically turns the prompt into a choice.
- **Framework:** required or defaulted category where React and Vue are mutually exclusive members.
- **Unit testing:** single-choice category with options such as Node test, Bun test, Vitest, and Jest. The selected member replaces the base test config and script rather than layering on top.
- **Git workflow:** a parent group containing sibling categories **Git hooks** (Husky, standalone) and **Versioning** (semantic-release, changesets, ...). Both categories require Git initialization, but Git hooks do not require a versioning tool. lint-staged and commitlint remain add-ons requiring Husky; combining them shares one Husky installation and composes hooks.
- **Environment:** check the dossiers before treating it as one category. Platform/runtime (Node, Bun, browser, universal) and UI framework can be separate dimensions when they combine.

## Single-tool mode

1. **Confirm scope and prior work.** Check whether `docs/tooling/<slug>.md` exists; update it instead of creating a duplicate. Note overlaps with other dossiers and category peers (`husky-lint-staged` and `commitlint` share Husky; test frameworks share the unit-testing category; React and Vue are members of the framework category; ESLint depends on TypeScript and framework answers; Git hooks and versioning share the Git prerequisite). If an existing decision must change, record why in the dossier.
2. **Check for the feature contract.** Look for an accepted spec/ADR and implementation of the composable-feature model.
   - **Design mode:** if the contract does not exist yet, complete the dossier and stop before adding runtime modules or a competing layout. Keep proposed config content in the dossier. Set status to `designed`.
   - **Implementation mode:** follow the contract's layout and contribution API. Do not invent a parallel framework.
3. **Research the tool's current setup.** Use official documentation and verify the versions you propose against the generated package's supported Node.js and Bun versions. Record the documentation links, versions, and date in the dossier. Prefer stable releases; justify any pre-release.
4. **Design the contribution.** Fill every section of the dossier template:
   - **Category and selection:** record the feature's category (or standalone add-on), parent group, category metadata if new (id, label, description, required/optional, ordered members), default member including context-derived defaults, activation and requirement rules, and flag/`--yes`/non-TTY behavior. State if the feature replaces base files or scripts.
   - **Prompts:** declarative, namespaced by feature, skippable by flags and `--yes`, and safe for non-TTY runs. Derive values from context instead of asking questions that can contradict earlier answers.
   - **Dependencies:** feature data, not package-manager side effects. Include the package field (`dependencies`, `devDependencies`, `peerDependencies`), the range, and why. Never rely on `bun add`/`npm install` to decide what belongs in the generated `package.json`; the plan merges declarations and runs one install.
   - **Files and variants:** target paths, template sources or inline content, conditions, and rendering. Each target must resolve to exactly one winner. Use closed predicates or typed code, not an expression language or `eval`.
   - **Shared documents:** explicit contributions and merge rules for `package.json`, `.gitignore`, git hooks, lint-staged, build config, test setup, and README. Never text-patch a file owned by another feature, and state the expected conflict error.
   - **Relations and ordering:** explicit feature or capability requirements, conflicts, optional implications, prompt order, and config derived from other features (for example, ESLint presets from TypeScript or framework choices). Do not use category IDs as requirements.
   - **Commands and post-install:** package scripts and prepare behavior; no arbitrary shell commands from data. Cover declining install and declining Git.
   - **Edge cases and acceptance criteria:** `--yes`, flags, non-TTY, no install, no Git, module system, package-manager differences, reproducible generated output.
5. **Implement when allowed.**
   - Add only the files owned by this tool (feature module, tool templates, mirrored tests) using the contract's paths.
   - Leave shared wiring—registration, CLI flags, prompt ordering, shared-document merger changes, exports—to wrap-up. List every deferred edit in the dossier's wrap-up handoff.
   - Keep the core pure and inject I/O through existing interfaces. Do not add a runtime dependency to `create-js-pkg` to generate configuration.
   - Test category selection (singleton auto-resolution, multi-member choice, required prerequisites auto-enabled or rejected), prompt answers, `--yes`, non-TTY defaults, conditional variants, shared-document merges and conflicts, unsafe paths, rendered output, dry-run, and representative combinations with related features.
   - Mark the dossier `implemented` only when its acceptance criteria pass; otherwise use `blocked` and record the blocker.
6. **Finish the session.** Complete open questions and the wrap-up handoff. Run `bun run gate` when files changed, and follow `.agents/rules/git.md` for any commits. Do not include unrelated pre-existing changes.

## Wrap-up mode

1. **Collect the dossiers.** Read every file under `docs/tooling/`. Resolve open questions and blockers with the user before coding.
2. **Reconcile cross-tool behavior.** Establish or update the feature contract, category/group registry and selection rules (required/optional categories, parent activation, singleton auto-resolution, context-aware defaults, flag mapping, requirement auto-enable or rejection policy), CLI prompt order, shared-document merge rules, dependency-version conflicts, command ordering, and interactions (TypeScript with frameworks and ESLint, test-framework replacement of the base runner, shared Husky pieces, Git prerequisites for hooks and versioning, React/Vue exclusion).
3. **Integrate.** Wire the tool features into the CLI, apply deferred shared edits from every handoff, and follow the feature spec/ADR process for any missing contract decision.
4. **Verify combinations.** Add integration tests for representative generated projects, including dry-run, `--yes`, non-TTY, and declined install/Git. Check generated projects work on both Node.js and Bun where applicable.
5. **Close out.** Update the README, docs, architecture map, and harness if conventions changed. Mark dossiers `implemented`. Run `bun run gate`; use `prepare-pr` for the handoff.

## Guardrails

- One session owns one setup unless the user explicitly treats coupled options as one feature.
- Keep tool-owned work isolated; shared edits wait for wrap-up.
- Do not duplicate configuration across files when a structured shared-document contribution can merge it.
- Do not let the package manager own composition or write dependencies incrementally.
- Do not add a condition/path DSL, evaluate user strings as code, or run arbitrary manifest commands.
- Express mutual exclusion through category membership, not pairwise conflicts between members of the same category. Keep cross-category and add-on dependencies explicit.
- Do not infer functional dependencies from nesting and do not auto-select an arbitrary parent-category member for a child; require a specific feature or capability.
- Do not change an accepted ADR without superseding it, and never edit `package.json#version` or release artifacts.
