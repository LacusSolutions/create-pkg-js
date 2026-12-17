# create-js-pkg

[![NPM Latest Version](https://img.shields.io/npm/v/create-js-pkg)](https://npmjs.com/package/create-js-pkg)
[![Downloads Count](https://img.shields.io/npm/dm/create-js-pkg.svg)](https://npmjs.com/package/create-js-pkg)
[![Test Status](https://img.shields.io/github/actions/workflow/status/LacusSolutions/create-pkg-js/release.yml?label=ci/cd)](https://github.com/LacusSolutions/create-pkg-js/actions)
[![Last Update Date](https://img.shields.io/github/last-commit/LacusSolutions/create-pkg-js)](https://github.com/LacusSolutions/create-pkg-js)
[![Project License](https://img.shields.io/github/license/LacusSolutions/create-pkg-js)](https://github.com/LacusSolutions/create-pkg-js/blob/main/LICENSE)

Interactive CLI to scaffold JavaScript/TypeScript packages. It runs on both **Node.js** and **Bun** — the same installed package executes on whichever runtime invoked it.

> **Status:** scaffolding MVP with composable tool setups. It generates a JavaScript or TypeScript package with Rollup and optional TypeScript, React, ESLint, test runner, Husky/Git hook, and Semantic Release configurations, then optionally installs dependencies and initializes a Git repository. The generated project uses the same source code on Node.js and Bun.

## Requirements

- **Node.js** 22.13 or newer, or **Bun** 1.4 or newer.

## Usage

```bash
# npm
npx create-js-pkg

# Bun
bunx create-js-pkg

# pnpm
pnpm dlx create-js-pkg

# Yarn
yarn dlx create-js-pkg
```

With no arguments, the CLI scaffolds into the current directory and asks for the package name, optional tool setups (TypeScript, React, ESLint, test runner and test placement, Git initialization, Husky hook presets, Semantic Release), description, keywords, author, package manager, and whether to install dependencies. The name prompt suggests the directory's deepest segment, normalized to an npm-safe name: `foo/Bar Baz` suggests `bar-baz`. The author prompt defaults to your global Git identity as `Name <email>`.

The name is checked against the npm registry. If it is already taken, the CLI explains the publishing constraint, recommends a `@scope/` name, and offers to keep the name with `"private": true` or try another one. With `--yes`, the project is marked private automatically.

### Options

| Option                               | Description                                                          |
| ------------------------------------ | -------------------------------------------------------------------- |
| `-n, --name <name>`                  | Package name                                                         |
| `-d, --description <text>`           | Package description                                                  |
| `-k, --keywords <list>`              | Comma-separated package keywords                                     |
| `-a, --author <name>`                | Package author                                                       |
| `-p, --package-manager <manager>`    | `bun`, `npm`, `pnpm`, or `yarn`                                      |
| `-y, --yes`                          | Accept defaults and skip prompts                                     |
| `--dry-run`                          | Print the plan without writing files or commands                     |
| `--no-install`                       | Skip dependency installation                                         |
| `--no-git`                           | Skip `git init`                                                      |
| `--typescript` / `--no-typescript`   | Enable or disable TypeScript                                         |
| `--react` / `--no-react`             | Enable or disable React                                              |
| `--react-min-version <version>`      | Minimum React version: `19`, `18`, `17`, or `16.8`                   |
| `--eslint` / `--no-eslint`           | Enable or disable ESLint                                             |
| `--eslint-config <preset>`           | `node`, `browser`, `sharedNodeAndBrowser`, `react`, `vue`, or `next` |
| `--husky` / `--no-husky`             | Enable or disable Husky                                              |
| `--husky-hooks <list>`               | Comma-separated hook presets: `lint-staged`, `commitlint`, `quality` |
| `--commitlint` / `--no-commitlint`   | Enable or disable Commitlint (implies Husky)                         |
| `--lint-staged` / `--no-lint-staged` | Enable or disable lint-staged (implies Husky and requires a linter)  |
| `--semantic-release`                 | Enable Semantic Release (requires Git and a publishable package)     |
| `--no-semantic-release`              | Disable Semantic Release                                             |
| `--node-test` / `--no-node-test`     | Select or exclude Node.js's built-in test runner                     |
| `--bun-test` / `--no-bun-test`       | Select or exclude Bun test (Bun package manager only)                |
| `--vitest` / `--no-vitest`           | Select or exclude Vitest                                             |
| `--jest` / `--no-jest`               | Select or exclude Jest                                               |
| `--test-location <location>`         | `tests`, `colocated`, or `src-tests`                                 |
| `-h, --help`                         | Print the usage and exit                                             |

The first positional argument is the target directory; when omitted, it defaults to `.`. Options accept both `--name value` and `--name=value`. Feature flags that conflict (such as `--node-test --vitest` or `--typescript --no-typescript`) fail instead of silently picking one.

```bash
npx create-js-pkg my-package
npx create-js-pkg my-package --description "My package" --author "Ada Lovelace"
npx create-js-pkg my-package --keywords "cli, scaffold"
npx create-js-pkg my-package --typescript --eslint --vitest
npx create-js-pkg my-package --react --react-min-version 18 --typescript --eslint
bunx create-js-pkg my-package --yes
npx create-js-pkg --name @scope/pkg --dry-run
```

### Composable tool setups

Optional tools belong to categories (macro-settings). A category with one member resolves directly once enabled; a category with several members asks for a single choice. Supported setups in this increment:

- **Type safety:** TypeScript source/tests, `tsconfig.json`, `type-check`, declarations, and an esbuild/dts Rollup build.
- **Framework:** React components with automatic (17–19) or classic (16.8) JSX, peer dependencies, and framework-aware build/ESLint/test configuration. Vue is not part of this increment and still uses Vite in its design dossier.
- **Linting:** ESLint via `eslint-config-any`; React derives the `react` preset automatically.
- **Unit testing:** one of Node.js test, Bun test, Vitest, or Jest, with shared test placement (`tests/`, beside source, or `src/__tests__/`). Bun test is only available for Bun-managed projects; non-Bun managers default to Node's runner.
- **Git hooks:** Husky, with optional Commitlint, lint-staged (requires ESLint), and pre-push quality checks (`type-check`, `lint`, `test` when available). Add-ons share one Husky installation. Husky requires Git initialization.
- **Versioning:** Semantic Release with `.releaserc` and a GitHub Actions release workflow. It requires Git initialization and a publishable (non-private) package.

Dependencies are merged into the generated `package.json` during planning; one package-manager install runs after files are written.

### Non-interactive runs

A run without a TTY cannot prompt. Pass `--yes` to use defaults, or supply the values you need through flags:

```bash
npx create-js-pkg my-package --yes --no-install --no-git
```

| Value           | Default                                                           |
| --------------- | ----------------------------------------------------------------- |
| Description     | `A JavaScript package.` (`A TypeScript package.` with TypeScript) |
| Keywords        | Empty                                                             |
| Author          | The global Git identity as `Name <email>`, else empty             |
| Package manager | The manager that invoked the CLI, else Bun → `bun`, Node → `npm`  |
| Features        | All optional tools disabled                                       |
| Test runner     | `bun-test` for `bun`; `node-test` otherwise                       |
| Test location   | `tests`                                                           |
| Install         | Yes                                                               |
| Git             | Yes                                                               |

The package manager resolution order is `--package-manager`, then the manager detected from `npm_config_user_agent`, then the runtime default.

## What it generates

```text
my-package/
├── .gitignore
├── LICENSE
├── README.md
├── package.json
├── rollup.config.js
├── src/
│   └── index.js
└── tests/
    └── index.test.js
```

- ESM source with Rollup; TypeScript and React replace the source/test variants and extend the build configuration.
- The default JavaScript source exports `sayHi(name = 'World')`. React exports `useGreeting` and `SayHi`.
- The selected test runner owns the test file and the `test`, `test:watch`, and `test:coverage` scripts where supported. Non-Bun managers default to Node's built-in runner; Bun-managed projects default to Bun test.
- `package.json` includes `prepack` and `publishConfig`; optional features merge dependencies, scripts, peer dependencies, `exports`, and configuration fields without text patching.
- README requirements, usage, scripts, Git hooks, and releasing sections are composed from the enabled features.

The generated project is runtime-agnostic for its source and build output: it works on Node.js and Bun, except where a selected tool explicitly requires one runtime (for example Jest or Vitest tests require Node.js, and Bun test requires Bun).

### Dry run

`--dry-run` resolves the configuration and prints every file and command that would run, without touching the filesystem or spawning processes:

```text
Dry run — no files written.
Target: /work/demo

Files:
  package.json
  rollup.config.js
  ...
```

### Conflicts

The CLI refuses to write into a path that is a file or a non-empty directory. Missing directories and empty directories are reused.

## Development

The project is managed with **Bun**.

```bash
bun install          # install dependencies
bun run dev          # run the CLI from source (no build)
bun run build        # bundle the CLI into bin/index.mjs
bun run type-check   # TypeScript without emitting files
bun run lint         # ESLint + Prettier
bun run test         # Bun tests with LCOV coverage
bun run test:e2e     # end-to-end suite only
bun run test:e2e:generated # real install/build/test tier (network required)
bun run gate         # every deterministic gate
```

Build artifacts are written to `bin/` (git-ignored). The published package contains `bin/`, `templates/`, `README.md`, and `LICENSE`; source, tests, docs, and the agent harness are excluded.

Releases are automated with **semantic-release**. Work is promoted through the `alpha` → `beta` → `next` → `main` channels: pushing to `alpha`, `beta`, or `next` publishes prereleases (`x.y.z-alpha.N`, `x.y.z-beta.N`, `x.y.z-rc.N`) under the matching NPM tag, and pushing to `main` publishes the stable version under `latest`.

## Documentation

- [Contributing](docs/CONTRIBUTING.md)
- [Development](docs/development.md)
- [Architecture](docs/architecture.md)
- [Testing](docs/testing.md)
- [Releasing](docs/releasing.md)
- [Specs](docs/specs/) and [architecture decisions](docs/adr/)

## License

[MIT](LICENSE) © [Lacus Solutions](https://github.com/LacusSolutions)
