# create-js-pkg

[![NPM Latest Version](https://img.shields.io/npm/v/create-js-pkg)](https://npmjs.com/package/create-js-pkg)
[![Downloads Count](https://img.shields.io/npm/dm/create-js-pkg.svg)](https://npmjs.com/package/create-js-pkg)
[![Test Status](https://img.shields.io/github/actions/workflow/status/LacusSolutions/create-pkg-js/release.yml?label=ci/cd)](https://github.com/LacusSolutions/create-pkg-js/actions)
[![Last Update Date](https://img.shields.io/github/last-commit/LacusSolutions/create-pkg-js)](https://github.com/LacusSolutions/create-pkg-js)
[![Project License](https://img.shields.io/github/license/LacusSolutions/create-pkg-js)](https://github.com/LacusSolutions/create-pkg-js/blob/main/LICENSE)

Interactive CLI to scaffold JavaScript/TypeScript packages. It runs on both **Node.js** and **Bun** — the same installed package executes on whichever runtime invoked it.

> **Status:** proof of concept. This release prints an ASCII banner, detects the runtime and the invoking package manager, and asks for a name. The scaffolding logic comes next.

## Requirements

- **Node.js** 20.17 or newer, or **Bun** 1.1 or newer.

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

### Options

| Option              | Description                                |
| ------------------- | ------------------------------------------ |
| `-n, --name <name>` | Greet a specific name instead of prompting |
| `-h, --help`        | Print the usage and exit                   |

```bash
npx create-js-pkg --name Ada
```

When stdin is not a TTY, the CLI skips the prompt and greets `World`, so it can run unattended in scripts and CI.

## What it demonstrates

| Concern                   | Package                                                                          |
| ------------------------- | -------------------------------------------------------------------------------- |
| Terminal colors           | [`picocolors`](https://npmjs.com/package/picocolors)                             |
| Interactive input         | [`@inquirer/prompts`](https://npmjs.com/package/@inquirer/prompts)               |
| ASCII-art banner          | [`figlet`](https://npmjs.com/package/figlet)                                     |
| Package manager detection | [`package-manager-detector`](https://npmjs.com/package/package-manager-detector) |

Runtime detection is built in: Bun sets `process.versions.bun`, and Node.js does not. Package manager detection reads `npm_config_user_agent` first and falls back to the lockfile in the current directory.

`bunx` honors the Node.js shebang and starts Node.js when it is installed, so the entry point re-executes itself with Bun in that case — `bunx create-js-pkg` really runs on Bun. When Node.js is absent, `bunx` already falls back to Bun and no relaunch happens.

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

Build artifacts are written to `bin/` (git-ignored) and published to NPM. Only `bin/`, `README.md` and `LICENSE` are included in the published package.

Releases are automated with **semantic-release**. Pushing conventional commits to `main` publishes the next version under the `latest` NPM tag; pushing to `next` publishes prereleases (`x.y.z-next.N`) under the `next` tag.

## Documentation

- [Contributing](docs/CONTRIBUTING.md)
- [Development](docs/development.md)
- [Architecture](docs/architecture.md)
- [Testing](docs/testing.md)
- [Releasing](docs/releasing.md)

## License

[MIT](LICENSE) © [Lacus Solutions](https://github.com/LacusSolutions)
