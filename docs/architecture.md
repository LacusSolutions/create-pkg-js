# Architecture

## What the package does today

`create-js-pkg` is an interactive CLI that scaffolds JavaScript/TypeScript packages. The current release is a proof of concept: it prints an ASCII banner, detects whether it runs on Node.js or Bun, detects the package manager that invoked it, and asks for a name (or takes `--name`). Scaffolding is the next milestone.

## Runtime flow

```text
process start
  └── src/bin.ts
        ├── shouldRelaunchWithBun? → spawn Bun with the same arguments
        └── run()
              ├── parseArgs(argv)
              ├── detectRuntime()
              ├── detectPackageManager()
              ├── renderBanner()
              └── prompt (interactive) or fallback name
```

`src/bin.ts` is the executable entry point. It calls `run()` and maps thrown errors to a `create-js-pkg:` message and a non-zero exit code. When `bunx` starts the package under Node.js, `bin.ts` re-executes the CLI with Bun so the advertised Bun behavior is real.

## Modules

| Module               | Responsibility                                                                 |
| -------------------- | ------------------------------------------------------------------------------ |
| `src/bin.ts`         | Process entry, Bun relaunch, top-level error handling                          |
| `src/cli.ts`         | Interaction flow, default terminal I/O, runtime label formatting               |
| `src/args.ts`        | Pure argument parsing, `CliOptions`, `HELP_TEXT`                               |
| `src/banner.ts`      | Pure figlet + picocolors banner rendering                                      |
| `src/environment.ts` | Runtime detection, user-agent parsing, package-manager detection, invoker text |
| `src/index.ts`       | Public barrel; named exports only                                              |

## Dependency rules

- `bin` depends on `cli` and `environment`.
- `cli` depends on `args`, `banner`, and `environment`.
- `args`, `banner`, and `environment` do not depend on each other.
- `index` re-exports the public surface; it is not imported by runtime modules.
- No cycles.

## Injectable boundaries

The CLI keeps process access at the edges:

- `run(argv, io)` accepts arguments and a `CliIO` with `isInteractive`, `print`, and `promptName`.
- `detectRuntime(versions)` accepts `process.versions` as a parameter.
- `detectPackageManager({ cwd, env, userAgent })` accepts the working directory, environment, and user agent.
- `parseArgs(argv)` and `renderBanner(text)` are pure.

Tests use these boundaries to avoid the real terminal, network, and user home directory.

## Package-manager detection

Detection prefers the `npm_config_user_agent` header, which identifies the package manager that launched the CLI. If the header is missing or unknown, it falls back to the lockfile in the current directory through `package-manager-detector`. The result is mapped to a ready-to-run command such as `bunx create-js-pkg` or `pnpm dlx create-js-pkg`.

## Build

Rollup bundles `src/bin.ts` into `bin/index.mjs`:

- ESM output with a sourcemap.
- Shebang and license banner prepended.
- Executable bit set after the bundle is written.
- Runtime dependencies and Node.js built-ins kept external, so the installed dependency tree and the invoking runtime are used.

`package.json#files` limits the published package to `bin/`, `README.md`, and `LICENSE`.

## Release

semantic-release runs on `main` and `next`. It analyzes conventional commits, publishes to npm, creates the tag and release notes, and then commits the `package.json` version bump through `scripts/release-commit.mjs`. The version commit happens only after every publish plugin succeeds, so a failed publish leaves no release commit. See [releasing.md](releasing.md).

## Design decisions

- **Functional API.** No classes around the CLI; behavior is composed from small functions.
- **Injected process state.** Runtime versions, environment, working directory, and terminal I/O are parameters, not globals.
- **Dual runtime.** Node.js and Bun are both first-class; Bun-specific behavior is checked through `process.versions.bun`.
- **Thin public surface.** `src/index.ts` exposes only what is tested in `tests/exports.test.ts`.
- **Single build output.** One bundled entry point keeps the published package small.
- **Agent-agnostic harness.** Instructions live in `AGENTS.md` and `.agents/`; `CLAUDE.md` is a one-line shim.

## Where to change what

| Change                               | Files                                                 |
| ------------------------------------ | ----------------------------------------------------- |
| CLI flag or help text                | `src/args.ts`, `src/cli.ts`, tests, `README.md`       |
| Prompt or interaction flow           | `src/cli.ts`, `tests/cli.test.ts`, `README.md`        |
| Runtime or package-manager detection | `src/environment.ts`, `tests/environment.test.ts`     |
| Public API surface                   | `src/index.ts`, `tests/exports.test.ts`               |
| Build or bundle behavior             | `rollup.config.mjs`, `tsconfig.json`, CI              |
| Release behavior                     | `.releaserc`, `scripts/release-commit.mjs`, workflows |
| Human documentation                  | `docs/`, `README.md`                                  |
| Agent rules and conventions          | `.agents/`, `AGENTS.md`                               |
