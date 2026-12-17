# 0003 — Composable tool setups

- **Status:** Accepted
- **Date:** 2026-12-17
- **Decisions:** [ADR 0004](../adr/0004-composable-tool-features.md)

## Summary

Replace the single fixed configuration path with composable tool features. Users can combine TypeScript, React, ESLint, a unit-testing runner, Git hooks, and Semantic Release; the CLI resolves defaults and conflicts, then pure composition builds one deterministic scaffold plan. Vue is intentionally excluded from this increment.

## Goals

- Generate modular configurations from feature selections without one template per combination.
- Keep plan-then-apply pure, dry-run complete, and testable through injected adapters.
- Support Node.js and Bun for the CLI and for generated source/build output.
- Enforce mutually exclusive categories, prerequisites, and shared-file conflicts with actionable errors.

## Non-goals

- Vue support (its dossier uses Vite instead of Rollup).
- Adding lint-staged or Commitlint as independently prompted categories beyond their Husky hook integration.
- Reworking generated engine floors or verifying installs for every combination in CI.
- Third-party/external plugin loading.

## Categories and selection

| Category       | Presence | Members                                          |
| -------------- | -------- | ------------------------------------------------ |
| `type-safety`  | optional | `typescript`                                     |
| `framework`    | optional | `react`                                          |
| `linting`      | optional | `eslint`                                         |
| `unit-testing` | required | `node-test`, `bun-test`, `vitest`, `jest`        |
| `git-hooks`    | optional | `husky` (requires Git)                           |
| `versioning`   | optional | `semantic-release` (requires Git and public pkg) |

Git hooks and versioning are sibling categories under the `git-workflow` group; neither requires the other. Commitlint and lint-staged are add-ons that require Husky (lint-staged also requires a linter). Bun test is available only for the Bun package manager. React and Vue are mutually exclusive by framework category; Vue is not registered yet.

## Prompts and defaults

- Interactive order: package name → TypeScript → React (and minimum version) → ESLint (and preset) → package manager → test runner → test location → Git → Husky → Husky hook presets → Semantic Release → description → keywords → author → install.
- `--yes` enables no optional tools, defaults React to 19, test placement to `tests`, and selects Bun test for `bun` or Node test otherwise.
- Description defaults to `A TypeScript package.` when TypeScript is enabled, else `A JavaScript package.`.
- React derives the ESLint `react` preset; an incompatible explicit `--eslint-config` fails.
- Test runner flags conflict with each other; `--no-node-test` on a non-Bun manager without another runner fails; `--no-bun-test` on Bun falls back to Node test.

## CLI contract

All feature flags in the README are supported. Conflicting positive/negative pairs fail instead of last-one-wins, and `--react-min-version`, `--eslint-config`, and `--husky-hooks` imply their parent feature. Value errors name the accepted values.

## Feature contributions

- **TypeScript:** `tsconfig.json`, `.ts` source/tests, `type-check`, declaration `types`/`exports`, esbuild/dts/delete Rollup config, and its dev dependencies.
- **React:** `.jsx`/`.tsx` source/tests, React 16.8 classic or 17–19 automatic runtime, peer `react`, dev/type dependencies, JSX Rollup config, tsconfig `jsx`, README usage/peer note, and ESLint preset derivation.
- **ESLint:** `eslint.config.mjs` using the selected `eslint-config-any` factory, `lint`/`lint:fix` scripts, and dependencies.
- **Unit testing:** one runner owns the test template and `test`/`test:watch`/`test:coverage` scripts, `tsx` only where needed, Vitest/Jest configs, Bun's conditional `bunfig.toml`, `.vitest/` ignore entry, and runtime requirement notes. Shared test placement controls paths, imports, and explicit Node commands.
- **Git hooks:** Husky `prepare` script and dependency, placeholder hooks (`pre-commit`, `commit-msg`, `pre-push`), optional quality pre-push lines using available scripts, Commitlint config/hook, and lint-staged package field/hook. One Husky installation is shared.
- **Semantic Release:** `.releaserc`, conditional `.github/workflows/release.yml`, `release` script, six dev dependencies, and README Releasing section.
- **README:** requirements, usage, scripts, and extra sections are composed from structured contributions.
- **package.json:** base manifest is parsed, `scripts.test` is owned by the test runner, dependencies merge by field/package with identical-range collapsing, and conflicts throw.

## Acceptance criteria

- Default JavaScript output for non-Bun managers uses `node:test` and Node scripts; Bun-managed defaults use Bun test templates and scripts.
- TypeScript, ESLint, React, test runners, Husky add-ons, and Semantic Release generate their documented files, dependencies, scripts, and README sections individually and in representative combinations.
- Dry-run lists feature files and commands without writing or spawning.
- Invalid combinations (Bun test on npm, Husky without Git, lint-staged without ESLint, Semantic Release on a private package, conflicting flags) fail before writing.
- Unit, composer, prompt, and CLI tests cover the feature matrix; `bun run gate` passes.
