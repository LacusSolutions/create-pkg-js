# Architecture

## What the package does today

`create-js-pkg` is an interactive CLI that scaffolds a JavaScript or TypeScript package from composable tool features. It resolves a package configuration and feature selections, loads the base template and feature assets shipped in `templates/`, composes a complete plan of files and commands, and applies it. `--dry-run` prints the plan without touching the filesystem or spawning processes.

The generated project works on Node.js and Bun: ESM source and Rollup output are shared, while optional tools (TypeScript, React, ESLint, a chosen test runner, Husky hooks, and Semantic Release) contribute their own files, dependencies, scripts, and shared-document merges.

## Runtime flow

```text
process start
  └── src/bin.ts
        ├── shouldRelaunchWithBun? → spawn Bun with the same arguments
        └── run()
              ├── parseArgs(argv)
              ├── detectRuntime(process.versions)
              ├── detectPackageManager({ cwd, env })
              ├── renderBanner()
              ├── collectPackageConfig()  ← prompts or flags/defaults
              ├── assertTargetAvailable()
              ├── loadTemplate() and loadFeatureTemplates()
              ├── buildScaffoldPlan() ← composes features when selected
              ├── dry run? → formatScaffoldPlan()
              └── applyScaffoldPlan() → write files, run git init and install
```

`src/bin.ts` is the executable entry point. It calls `run()` and maps thrown errors to a `create-js-pkg:` message and a non-zero exit code. When `bunx` starts the package under Node.js, `bin.ts` re-executes the CLI with Bun so the advertised Bun behavior is real.

## Modules

| Module                                  | Responsibility                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| `src/bin.ts`                            | Process entry, Bun relaunch, top-level error handling                              |
| `src/cli.ts`                            | Interaction flow, default terminal I/O, summary and next steps                     |
| `src/args.ts`                           | Pure argument parsing, `CliOptions`, `HELP_TEXT`                                   |
| `src/banner.ts`                         | Pure banner rendering with the application name, version, and width-aware art      |
| `src/environment.ts`                    | Runtime detection, user-agent parsing, package-manager detection, invoker text     |
| `src/io.ts`                             | `CliIO` contract for printing and prompting                                        |
| `src/package-manager.ts`                | Supported managers, detection normalization, defaults, test command                |
| `src/paths.ts`                          | `DEFAULT_TEMPLATE_ROOT` and `PACKAGE_JSON_PATH` resolved from source or bundle     |
| `src/lib/argument-parser.ts`            | `ArgumentParser` contract and cac-backed implementation                            |
| `src/lib/ascii-art.ts`                  | `AsciiArtRenderer` contract and figlet-backed implementation                       |
| `src/lib/colors.ts`                     | `Colors` contract and picocolors-backed implementation                             |
| `src/lib/commands.ts`                   | `CommandRunner` contract and execa-backed implementation, including output capture |
| `src/lib/filesystem.ts`                 | `FileSystem` contract and `node:fs/promises` implementation                        |
| `src/lib/glob.ts`                       | `Globber` contract and tinyglobby-backed implementation                            |
| `src/lib/logger.ts`                     | `Logger` contract and consola-backed implementation                                |
| `src/lib/npm-registry.ts`               | `PackageRegistry` contract and npm registry implementation                         |
| `src/lib/package-manager-detection.ts`  | `PackageManagerDetector` contract and detector-backed implementation               |
| `src/lib/prompts.ts`                    | `Prompter` contract, prompt option types, and clack-backed implementation          |
| `src/lib/spinner.ts`                    | `Spinner` and `SpinnerFactory` contracts and ora-backed implementation             |
| `src/lib/tasks.ts`                      | `TaskRunner` contract and listr2-backed implementation                             |
| `src/lib/terminal.ts`                   | `Terminal` contract and `process.stdout` implementation                            |
| `src/version.ts`                        | Reading the shipped `package.json` version through `FileSystem`                    |
| `src/scaffold/config.ts`                | `PackageConfig`, name/keyword/author validation, formatting, and defaults          |
| `src/scaffold/git-identity.ts`          | Reading the global Git name and email through `CommandRunner`                      |
| `src/scaffold/prompts.ts`               | Resolving config from flags, colorized prompts, and `--yes` defaults               |
| `src/scaffold/template.ts`              | Loading and validating a template manifest and its files                           |
| `src/scaffold/render.ts`                | `{{key}}` and `{{json:key}}` placeholder rendering                                 |
| `src/scaffold/paths.ts`                 | Rejecting unsafe relative paths inside templates                                   |
| `src/scaffold/features/types.ts`        | `FeatureSelections` and defaults                                                   |
| `src/scaffold/features/catalog.ts`      | Categories, feature metadata, presets, and React version matrix                    |
| `src/scaffold/features/test-runners.ts` | Test path/import/script matrix, runner dependencies, and config/template variants  |
| `src/scaffold/features/git-hooks.ts`    | Validating and merging structured Git hook contributions                           |
| `src/scaffold/features/compose.ts`      | Pure feature composition: manifest merges, README sections, files, and conflicts   |
| `src/scaffold/plan.ts`                  | Building the pure scaffold plan and formatting dry-run output                      |
| `src/scaffold/apply.ts`                 | Target conflict checks, writing files, running post-scaffold commands              |
| `src/index.ts`                          | Public barrel; named exports only                                                  |

## Dependency rules

- `bin` depends on `cli` and `environment`.
- `cli` depends on `args`, `banner`, `environment`, `io`, `paths`, `package-manager`, `src/lib`, and `scaffold/*`.
- `scaffold/config`, `scaffold/render`, `scaffold/paths`, `scaffold/plan`, and `scaffold/features/*` are pure: no filesystem, process, or terminal access.
- `scaffold/prompts` and `scaffold/git-identity` depend on injected contracts (`CliIO`, `Colors`, `CommandRunner`); `scaffold/apply` depends on `FileSystem` and `CommandRunner`. None touch globals.
- Application modules outside `src/lib/` never import a runtime dependency directly; they import the interface and factory from `src/lib`.
- `index` re-exports the public surface; it is not imported by runtime modules.
- No cycles.

## Plan-then-apply

Scaffolding is split so that every decision is testable without I/O:

1. `collectPackageConfig` resolves the final `PackageConfig`: name, directory, description, keywords, author, license, year, package manager, install and git flags, feature selections (categories, conflicts, prompts), and the test command. The author default comes from `readGitIdentity`.
2. `loadTemplate` and `loadFeatureTemplates` read the base and feature manifests, validate every source and target path, and load the referenced files.
3. `buildScaffoldPlan` renders/composes the contents, produces every `PlannedFile`, merges shared documents, and appends `git init` and `<pm> install` when requested.
4. `assertTargetAvailable` rejects file targets and non-empty directories.
5. `applyScaffoldPlan` creates directories, writes files, and runs the planned commands in the target directory.

`--dry-run` stops after step 3 and prints `formatScaffoldPlan`. Tests stop before step 5 or use in-memory fakes.

## Package-manager resolution

The manager is resolved once, in this order:

1. `--package-manager`.
2. The manager that invoked the CLI, from `npm_config_user_agent`, normalized to `bun`, `npm`, `pnpm`, or `yarn`.
3. The runtime default: Bun → `bun`, Node.js → `npm`.

The resolved manager controls the install command and the default unit-testing member: `bun-test` for Bun, `node-test` for npm, pnpm, and yarn. Tests can explicitly choose another runner; Bun test is restricted to the Bun package manager.

## Composable features

Optional tools are modeled as categories. Singleton categories (TypeScript, React, ESLint, Husky, Semantic Release) resolve directly once active; the required `unit-testing` category chooses one of Node test, Bun test, Vitest, or Jest. Add-ons Commitlint and lint-staged require Husky; Husky and Semantic Release require Git; Semantic Release also requires a public package. `FeatureSelections` records the resolved choices, and `composeFeatureFiles` merges structured contributions into `package.json`, README sections, Git hooks, and file variants without text patching. Conflicts throw.

## Templates

Templates live in `templates/<name>/` and feature assets in `templates/features/`, both shipping in the npm package. Each directory has a `template.json` manifest:

```json
{
  "name": "vanilla-js",
  "files": [{ "source": "src/index.js", "target": "src/index.js" }]
}
```

Entries may set `"render": false` to copy a file verbatim; rendering is on by default. Rendering supports `{{key}}` for raw values and `{{json:key}}` for JSON-encoded strings. Unknown placeholders throw, so a template typo fails loudly instead of shipping broken output.

`DEFAULT_TEMPLATE_ROOT` uses `import.meta.url`, so it resolves correctly both from `src/` during development and from the bundled `bin/index.mjs`.

## Injectable boundaries

The CLI keeps process and filesystem access at the edges:

- `run(argv, io, dependencies)` accepts terminal I/O plus `Colors`, `FileSystem`, `CommandRunner`, `cwd`, `env`, `process.versions`, the clock, and the template root.
- `detectRuntime(versions)` accepts `process.versions` as a parameter.
- `detectPackageManager({ cwd, env })` accepts the working directory and environment.
- `parseArgs`, `renderBanner`, and everything under `scaffold/` except `apply`, `prompts`, and `git-identity` are pure.

Tests use these boundaries to avoid the real terminal, network, user home directory, and process spawning.

## Build

Rollup bundles `src/bin.ts` into `bin/index.mjs`:

- ESM output with a sourcemap.
- Shebang and license banner prepended.
- Executable bit set after the bundle is written.
- Runtime dependencies and Node.js built-ins kept external, so the installed dependency tree and the invoking runtime are used.

`package.json#files` limits the published package to `bin/`, `templates/`, `README.md`, and `LICENSE`.

## Release

semantic-release runs on `main` (tag `latest`), `next` (`x.y.z-rc.N`, tag `next`), `beta` (`x.y.z-beta.N`, tag `beta`), and `alpha` (`x.y.z-alpha.N`, tag `alpha`), with work promoted by merging `alpha` → `beta` → `next` → `main`. It analyzes conventional commits, publishes to npm, creates the tag and release notes, and then commits the `package.json` version bump through `scripts/release-commit.mjs`. The version commit happens only after every publish plugin succeeds, so a failed publish leaves no release commit. See [releasing.md](releasing.md).

## Design decisions

- **Functional API.** No classes around the CLI; behavior is composed from small functions.
- **Plan-then-apply.** All file content and command decisions happen in a pure plan; effects are isolated in one adapter-driven step.
- **Dependency inversion.** Every third-party package and platform resource sits behind an interface and a factory in `src/lib/`; consumers import the contract, not the package. Replacing a library is a local change.
- **Injected process state.** Runtime versions, environment, working directory, terminal I/O, filesystem, and command runner are parameters, not globals.
- **Dual runtime.** Node.js and Bun are both first-class; generated projects and the CLI itself use the same source on both.
- **Shipped templates.** Templates are real files under `templates/`, not embedded strings, so they can be read, diffed, and tested.
- **Thin public surface.** `src/index.ts` exposes only what is tested in `tests/exports.test.ts`.
- **Single build output.** One bundled entry point keeps the published package small.
- **Agent-agnostic harness.** Instructions live in `AGENTS.md` and `.agents/`; `CLAUDE.md` is a one-line shim.

## Where to change what

| Change                               | Files                                                          |
| ------------------------------------ | -------------------------------------------------------------- |
| CLI flag or help text                | `src/args.ts`, `src/cli.ts`, tests, `README.md`                |
| Prompt or interaction flow           | `src/scaffold/prompts.ts`, `tests/scaffold/prompts.test.ts`    |
| Runtime or package-manager detection | `src/environment.ts`, `src/package-manager.ts`, tests          |
| Generated files                      | `templates/vanilla-js/`, `templates/features/`, template tests |
| Feature selection or composition     | `src/scaffold/features/`, `src/scaffold/prompts.ts`, tests     |
| Plan or dry-run output               | `src/scaffold/plan.ts`, `tests/scaffold/plan.test.ts`          |
| Filesystem or command effects        | `src/scaffold/apply.ts`, `src/lib/`, tests                     |
| Public API surface                   | `src/index.ts`, `tests/exports.test.ts`                        |
| Build or bundle behavior             | `rollup.config.mjs`, `tsconfig.json`, CI                       |
| Release behavior                     | `.releaserc`, `scripts/release-commit.mjs`, workflows          |
| Human documentation                  | `docs/`, `README.md`                                           |
| Agent rules and conventions          | `.agents/`, `AGENTS.md`                                        |
