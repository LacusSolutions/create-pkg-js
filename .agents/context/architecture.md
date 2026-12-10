# Architecture (agent map)

## Runtime flow

`src/bin.ts` → `src/cli.ts` → `src/args.ts`, `src/banner.ts`, `src/environment.ts`.

- `src/bin.ts` is the executable entry point. It relaunches under Bun when `bunx` started it through Node.js; otherwise it calls `run()`.
- `src/cli.ts` owns the interaction: parse arguments, detect runtime and package manager, print, prompt. It accepts a `CliIO` object so tests never touch the real terminal.
- `src/args.ts` is pure argument parsing plus `HELP_TEXT`.
- `src/banner.ts` is pure rendering (figlet + picocolors).
- `src/environment.ts` is pure detection with injectable inputs (`versions`, `env`, `cwd`).
- `src/index.ts` is the public barrel. Only the symbols it exports are API.

## Dependency direction

`bin → cli → {args, banner, environment}`. `index → all modules` re-exports only. Modules must not import `bin` or `index`, and there must be no cycles.

## Build

Rollup bundles `src/bin.ts` into `bin/index.mjs` as ESM with a sourcemap, shebang, license banner, and executable bit. Runtime dependencies and Node.js built-ins stay external. `package.json#files` ships only `bin/`, `README.md`, and `LICENSE`.

## Release

semantic-release runs on `main` (tag `latest`) and `next` (tag `next`). It publishes to npm, creates the tag and release notes, then `scripts/release-commit.mjs` commits the `package.json` version bump only after a successful publish. CI mirrors the local gates in `.github/workflows/ci.yml`; releasing happens in `.github/workflows/release.yml`.

## Where to change what

| Change                               | Files                                                 |
| ------------------------------------ | ----------------------------------------------------- |
| CLI flag or help text                | `src/args.ts`, `src/cli.ts`, tests, `README.md`       |
| Prompt or interaction flow           | `src/cli.ts`, `tests/cli.test.ts`, `README.md`        |
| Runtime or package-manager detection | `src/environment.ts`, `tests/environment.test.ts`     |
| Public API surface                   | `src/index.ts`, `tests/exports.test.ts`               |
| Build or bundle behavior             | `rollup.config.mjs`, `tsconfig.json`, CI              |
| Release behavior                     | `.releaserc`, `scripts/release-commit.mjs`, workflows |
| Agent rules or conventions           | `.agents/`, `AGENTS.md`                               |
| Human documentation                  | `docs/`, `README.md`                                  |

For the narrative version, see [`docs/architecture.md`](../../docs/architecture.md).
