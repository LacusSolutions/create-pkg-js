# 0004 — Composable tool features and category selection

- **Status:** Accepted
- **Date:** 2026-12-17
- **Spec:** [Composable tool setups](../specs/0003-composable-tool-setups.md)

## Context

The scaffold started with a single vanilla JavaScript template. Users need to combine optional tooling such as TypeScript, React, ESLint, a test runner, Git hooks, and Semantic Release without maintaining one template per combination. Several options are mutually exclusive or depend on each other: test runners are single-choice, React and Vue cannot coexist, Husky hooks need Git, Commitlint and lint-staged need Husky, and Semantic Release needs Git and a public package.

Generated projects also share files: `package.json`, `README.md`, Rollup configuration, test files, and Git hooks. Copying or text-patching those files per feature would make combinations fragile.

## Decision

- **Categories model mutual exclusion.** Features belong to optional or required categories/macro-settings (`type-safety`, `framework`, `linting`, `unit-testing`, `git-hooks`, `versioning`, grouped under `git-workflow`). A category with one member resolves directly once active; a category with multiple members uses a single-select prompt. Add-ons such as Commitlint and lint-staged stay outside categories and declare explicit prerequisites.
- **Features compose through a pure project model.** `src/scaffold/features/` defines the feature catalog, test-runner matrix, Git hook merger, and a pure composer. The composer starts from the base template, parses `package.json`, merges structured contributions, selects source/test/config variants, and renders structured README sections. Conflict checks throw instead of silently overwriting shared fields.
- **Templates are owned per feature.** Base content remains in `templates/vanilla-js/`; feature content lives under `templates/features/` with its own manifest and ships in the package.
- **Plan then apply is unchanged.** `buildScaffoldPlan` receives the base template plus the loaded feature templates and returns the same `ScaffoldPlan` of files and commands. No feature runs during planning; one install command still runs after files are written.
- **Selection lives in the CLI layer.** `collectPackageConfig` resolves feature choices from flags, prompts, context-derived defaults (`--yes`, package manager, React runtime, ESLint preset derivation), validates conflicts and prerequisites, and stores a `FeatureSelections` object on `PackageConfig`.
- **Vue is excluded from this increment.** Its design dossier requires Vite instead of Rollup; keeping one bundler keeps the first implementation bounded. The framework category currently contains React and is ready for Vue to join later.
- **Dependencies are declared, not discovered by the package manager.** Feature modules contribute explicit ranges; the composer merges identical ranges and rejects conflicting ones.

## Consequences

- New tool settings can be added as feature modules and templates without creating combination templates.
- Shared files need structured merge rules; adding a new writer to `package.json`, `README.md`, or `.husky/*` requires respecting those rules or failing clearly.
- The default Bun-managed `--yes` output changes from `node:test` with `bun test` to Bun test's `bun:test` templates and three test scripts; non-Bun managers use the Node runner. TypeScript and React change base source/test extensions.
- Generated READMEs and package manifests are composed by code, so snapshot-like assertions should target parsed JSON and meaningful content instead of raw spacing.
- Vue, engine-floor reconciliation, and full install-time verification of every generated combination remain follow-up work.

## Alternatives considered

- **One template per combination.** Rejected: the number of combinations grows multiplicatively and duplicates config content.
- **Let the package manager merge dependencies into `package.json`.** Rejected: it breaks dry-run completeness, requires install to produce a valid manifest, and runs the manager repeatedly.
- **String-expression conditions in feature manifests.** Rejected: a custom predicate/path language would be harder to type, test, and secure than typed feature modules.
- **Write feature files with text patches.** Rejected: conflicts become silent overwrites; structured shared-document contributions make merging and errors explicit.
