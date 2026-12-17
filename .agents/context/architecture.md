# Architecture (agent map)

## Runtime flow

`src/bin.ts` → `src/cli.ts` → `src/args.ts`, `src/banner.ts`, `src/environment.ts`, `src/version.ts`, `src/scaffold/*`.

- `src/bin.ts` is the executable entry point. It relaunches under Bun when `bunx` started it through Node.js; otherwise it calls `run()`.
- `src/cli.ts` owns the flow: parse arguments, detect runtime and package manager, collect the package config (including feature selections), check the target, load the base template and feature templates, build the plan, then dry-run or apply. It accepts `CliIO` and optional resource implementations so tests never touch the real terminal, filesystem, or processes.
- `src/args.ts` is pure argument parsing plus `HELP_TEXT`.
- `src/banner.ts` is pure banner rendering through `src/lib`, including the application name, package version, and terminal-width-aware art.
- `src/version.ts` reads the version from the shipped `package.json` through the injected filesystem.
- `src/environment.ts` is pure detection with injectable inputs (`versions`, `env`, `cwd`).
- `src/package-manager.ts` normalizes detected agents, resolves the manager, and returns the test command.
- `src/io.ts` defines `CliIO`. `src/lib/` holds every external resource boundary: `filesystem` (`FileSystem`), `commands` (`CommandRunner`, including captured output), `terminal` (`Terminal`), `npm-registry` (`PackageRegistry`), and the wrappers for logging, prompts, argument parsing, colors, ASCII art, spinners, tasks, globbing, and package-manager detection.
- `src/scaffold/` is the feature: `config` (validation/defaults/formatting), `git-identity` (global Git name/email through `CommandRunner`), `prompts` (flags/colorized prompts/`--yes` and feature selection), `template` (base and feature manifest loading), `render` (`{{key}}` placeholders), `paths` (path safety), `plan` (pure file+command plan), `apply` (conflict check and effects).
- `src/scaffold/features/` owns composable tool setup logic: `types` (feature selections), `catalog` (categories, feature metadata, React version matrix), `test-runners` (test matrix/config/templates helpers), `git-hooks` (hook merge/validation), and `compose` (pure project composition: shared-document merges, README sections, file variants, and conflicts).
- `src/index.ts` is the public barrel. Only the symbols it exports are API.

## Dependency direction

`bin → cli → {args, banner, environment, package-manager, io, lib, scaffold/*}`. `scaffold/{config,render,paths,plan}` and `scaffold/features/*` stay pure; `scaffold/{prompts,git-identity,apply}` use injected contracts. `index → public modules` re-exports only. Application modules import resource interfaces from `src/lib`, never the package directly. Modules must not import `bin` or `index`, and there must be no cycles.

## Scaffolding model

Plan-then-apply: `buildScaffoldPlan` composes every file and lists every command without I/O; `--dry-run` stops there and prints the plan. `applyScaffoldPlan` writes files and runs commands through the injected contracts from `src/lib`. The base template lives in `templates/<name>/` and feature assets in `templates/features/` (manifest `template.json`), both shipped in the npm package.

Package manager order: `--package-manager` → invoking agent from `npm_config_user_agent` → runtime default (Bun → `bun`, Node.js → `npm`). The manager controls install and the default unit-testing member (`bun-test` on Bun, `node-test` otherwise). Feature selections are resolved in `scaffold/prompts`, classified by categories in `scaffold/features/catalog`, and composed by `scaffold/features/compose`.

## Build

Rollup bundles `src/bin.ts` into `bin/index.mjs` as ESM with a sourcemap, shebang, license banner, and executable bit. Runtime dependencies and Node.js built-ins stay external. `package.json#files` ships `bin/`, `templates/`, `README.md`, and `LICENSE`.

## Release

semantic-release runs on four channels: `main` (tag `latest`), `next` (`x.y.z-rc.N`, tag `next`), `beta` (`x.y.z-beta.N`, tag `beta`), and `alpha` (`x.y.z-alpha.N`, tag `alpha`). Work moves up by merging `alpha` → `beta` → `next` → `main`. It publishes to npm, creates the tag and release notes, then `scripts/release-commit.mjs` commits the `package.json` version bump only after a successful publish. CI mirrors the local gates in `.github/workflows/ci.yml`; releasing happens in `.github/workflows/release.yml`.

## Where to change what

| Change                               | Files                                                          |
| ------------------------------------ | -------------------------------------------------------------- |
| CLI flag or help text                | `src/args.ts`, `src/cli.ts`, tests, `README.md`                |
| Prompt or interaction flow           | `src/scaffold/prompts.ts`, `tests/scaffold/prompts.test.ts`    |
| Runtime or package-manager detection | `src/environment.ts`, `src/package-manager.ts`, tests          |
| Generated files                      | `templates/vanilla-js/`, `templates/features/`, template tests |
| Feature selection or composition     | `src/scaffold/features/`, `src/scaffold/prompts.ts`, tests     |
| Plan, dry-run, or apply behavior     | `src/scaffold/plan.ts`, `src/scaffold/apply.ts`, tests         |
| Third-party package or platform API  | Matching module in `src/lib/`, its test, and `package.json`    |
| Public API surface                   | `src/index.ts`, `tests/exports.test.ts`                        |
| Build or bundle behavior             | `rollup.config.mjs`, `tsconfig.json`, CI                       |
| Release behavior                     | `.releaserc`, `scripts/release-commit.mjs`, workflows          |
| Agent rules or conventions           | `.agents/`, `AGENTS.md`                                        |
| Human documentation                  | `docs/`, `README.md`                                           |

For the narrative version, see [`docs/architecture.md`](../../docs/architecture.md).
