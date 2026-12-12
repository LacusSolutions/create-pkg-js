# create-js-pkg

[![NPM Latest Version](https://img.shields.io/npm/v/create-js-pkg)](https://npmjs.com/package/create-js-pkg)
[![Downloads Count](https://img.shields.io/npm/dm/create-js-pkg.svg)](https://npmjs.com/package/create-js-pkg)
[![Test Status](https://img.shields.io/github/actions/workflow/status/LacusSolutions/create-pkg-js/release.yml?label=ci/cd)](https://github.com/LacusSolutions/create-pkg-js/actions)
[![Last Update Date](https://img.shields.io/github/last-commit/LacusSolutions/create-pkg-js)](https://github.com/LacusSolutions/create-pkg-js)
[![Project License](https://img.shields.io/github/license/LacusSolutions/create-pkg-js)](https://github.com/LacusSolutions/create-pkg-js/blob/main/LICENSE)

Interactive CLI to scaffold JavaScript packages. It runs on both **Node.js** and **Bun** — the same installed package executes on whichever runtime invoked it.

> **Status:** scaffolding MVP. It generates a vanilla JavaScript package with Rollup, optionally installs dependencies, and initializes a Git repository. The generated project uses the same source code on Node.js and Bun.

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

With no arguments, the CLI scaffolds into the current directory and asks for the package name, description, keywords, author, package manager, and whether to install dependencies and initialize Git. The name prompt suggests the directory's deepest segment, normalized to an npm-safe name: `foo/Bar Baz` suggests `bar-baz`. The author prompt defaults to your global Git identity as `Name <email>`.

The name is checked against the npm registry. If it is already taken, the CLI explains the publishing constraint, recommends a `@scope/` name, and offers to keep the name with `"private": true` or try another one. With `--yes`, the project is marked private automatically.

### Options

| Option                            | Description                                      |
| --------------------------------- | ------------------------------------------------ |
| `-n, --name <name>`               | Package name                                     |
| `-d, --description <text>`        | Package description                              |
| `-k, --keywords <list>`           | Comma-separated package keywords                 |
| `-a, --author <name>`             | Package author                                   |
| `-p, --package-manager <manager>` | `bun`, `npm`, `pnpm`, or `yarn`                  |
| `-y, --yes`                       | Accept defaults and skip prompts                 |
| `--dry-run`                       | Print the plan without writing files or commands |
| `--no-install`                    | Skip dependency installation                     |
| `--no-git`                        | Skip `git init`                                  |
| `-h, --help`                      | Print the usage and exit                         |

The first positional argument is the target directory; when omitted, it defaults to `.`. Options accept both `--name value` and `--name=value`.

```bash
npx create-js-pkg my-package
npx create-js-pkg my-package --description "My package" --author "Ada Lovelace"
npx create-js-pkg my-package --keywords "cli, scaffold"
bunx create-js-pkg my-package --yes
npx create-js-pkg --name @scope/pkg --dry-run
```

### Non-interactive runs

A run without a TTY cannot prompt. Pass `--yes` to use defaults, or supply the values you need through flags:

```bash
npx create-js-pkg my-package --yes --no-install --no-git
```

| Value           | Default                                                          |
| --------------- | ---------------------------------------------------------------- |
| Description     | `A JavaScript package.`                                          |
| Keywords        | Empty                                                            |
| Author          | The global Git identity as `Name <email>`, else empty            |
| Package manager | The manager that invoked the CLI, else Bun → `bun`, Node → `npm` |
| Install         | Yes                                                              |
| Git             | Yes                                                              |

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

- ESM vanilla JavaScript, no TypeScript or ES5 transpilation.
- `src/index.js` exports `sayHi(name = 'World')`.
- `tests/index.test.js` uses `node:test` and `node:assert/strict`, so it runs with both `node --test` and `bun test`.
- Rollup builds `src/index.js` into `dist/index.js`.
- `package.json` scripts use the selected package manager's test command: `bun test` or `node --test`.

The generated project is runtime-agnostic: its source, tests, and build output are identical whether the user works with Node.js or Bun.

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
