# Contributing to `create-js-pkg`

Thanks for your interest in improving this project. This guide covers setup, conventions, and the pull-request flow.

## Getting Started

### Prerequisites

- **Bun** 1.4 or newer — package management, tests, and local runs.
- **Node.js** 24 or newer — needed to run `semantic-release` locally; CI uses Node 26.
- **Git** — version control.

The project is managed by **Bun**. Use `bun install`, `bun run <script>`, and `bun test`; do not introduce `npm`, `pnpm`, or `yarn` lockfiles or scripts.

### Installation

```bash
git clone https://github.com/LacusSolutions/create-pkg-js.git
cd create-pkg-js
bun install
```

Verify the setup the same way CI does:

```bash
bun run build && bun run type-check && bun run lint && bun run test:ci
```

## Available Scripts

```bash
bun run dev          # Run the CLI from TypeScript source
bun run build        # Bundle the CLI into bin/index.mjs
bun run type-check   # Run TypeScript without emitting files
bun run lint         # Run ESLint (use lint:fix to auto-fix)
bun run test         # Run tests with LCOV coverage in tests/__coverage__/
bun run test:ci      # Run tests without coverage
bun run commit       # Interactive conventional-commit prompt
```

Maintainers and CI only:

```bash
bun run prepack      # Rebuild bin/ before publishing
bun run release      # Run semantic-release (Node 24+)
```

## Pre-commit Hooks

Husky installs three Git hooks:

- **pre-commit** — `lint-staged` runs `eslint --fix` on staged `*.{js,cjs,mjs,ts,mts}` files.
- **commit-msg** — `commitlint` validates the message against the conventional commits spec.
- **pre-push** — runs `bun run type-check` and `bun run test`.

Fix the reported problem instead of bypassing a hook with `--no-verify`.

## Project Structure

```text
create-js-pkg/
├── .github/workflows/     # CI and release workflows
├── .husky/                # Git hooks (pre-commit, commit-msg, pre-push)
├── src/
│   ├── index.ts           # Public barrel (named exports only)
│   ├── bin.ts             # Executable entry point
│   ├── cli.ts             # Interactive flow and terminal I/O
│   ├── args.ts            # Argument parsing and help text
│   ├── banner.ts          # figlet + picocolors banner
│   └── environment.ts     # Runtime and package manager detection
├── tests/                 # Bun tests, mirrored per module
├── rollup.config.mjs      # Single-file Rollup configuration
├── .releaserc             # semantic-release configuration
├── package.json
└── README.md
```

Guidelines:

- Source lives under `src/`; the built CLI goes to `bin/` and is never committed.
- Tests live under `tests/` with the `.test.ts` extension (never under `src/`).
- Do not add package-level ESLint or Prettier configs; use the root `eslint.config.mjs`.

## Contributing Guidelines

### What we are looking for

- Bug fixes in argument parsing, runtime detection, or package manager detection.
- New interactive flows and scaffolding steps, with documentation and tests.
- Documentation improvements in README examples and JSDoc.
- Tests for edge cases, non-TTY behavior, and error paths.
- Tooling improvements to the build, lint, or CI setup.

### What we are not looking for

- Browser support. This is a Node.js/Bun CLI and must stay that way.
- Breaking changes to the public API without prior discussion in an issue.
- OOP wrappers or classes around the functional API.
- Tests that bypass a failing lint/test or lower coverage.

## Development Workflow

1. Branch from an up-to-date `main`:

   ```bash
   git checkout -b feat/your-feature-name
   ```

2. Make your changes:
   - Keep the CLI working on both Node.js and Bun.
   - Add or update JSDoc on every touched public symbol.
   - Export new runtime symbols from `src/index.ts` and update `tests/exports.test.ts`.
   - Update the README when behavior or options change.

3. Validate before opening a PR:

   ```bash
   bun run build && bun run type-check && bun run lint && bun run test:ci
   ```

4. Commit with the conventional format:

   ```bash
   bun run commit
   # or
   git commit -m "feat: add package scaffolding flow"
   ```

5. Push and open a pull request against `main`.

## Testing

Tests use **Bun's built-in runner** (`bun:test`) — do not add Jest, Vitest, or other frameworks.

Follow the Better Specs pattern: nested `describe` blocks titled `when ...`, and `it` blocks describing the observable result.

```typescript
import { describe, expect, it } from 'bun:test';

import { parseArgs } from '../src/args';

describe('parseArgs', () => {
  describe('when a name is given', () => {
    it('captures the value', () => {
      expect(parseArgs(['--name', 'Ada'])).toEqual({ help: false, name: 'Ada' });
    });
  });
});
```

Requirements:

- One test file per module.
- Inject I/O and runtime versions instead of touching the real terminal.
- Cover the happy path, optional-parameter combinations, and every thrown error.
- Never let a test prompt interactively; pass a fake `CliIO`.
- Keep coverage high and review `tests/__coverage__/` when running `bun run test`.

## Code Style

### TypeScript

- Strict mode is enabled; avoid `any` and prefer `unknown` for untrusted input.
- Use `interface` for object shapes and `type` for unions.
- Use explicit return types on exported functions.
- Prefer `type` imports for type-only imports.
- Semicolons, single quotes, and 2-space indentation — ESLint and Prettier enforce formatting.

### Naming

- **Functions**: camelCase (`detectRuntime`, `invokerFor`)
- **Types/interfaces**: PascalCase (`PackageManagerInfo`, `CliIO`)
- **Constants**: UPPER_SNAKE_CASE (`DEFAULT_INVOKER`, `HELP_TEXT`)
- **Files**: kebab-case (`environment.ts`, `args.test.ts`)

## Commits and Releases

Releases are automated with **semantic-release**. The branch decides the release channel:

| Branch | NPM tag  | Version pattern |
| ------ | -------- | --------------- |
| `main` | `latest` | `x.y.z`         |
| `next` | `next`   | `x.y.z-next.N`  |

Your commit message determines the next version:

| Commit type                                    | Release |
| ---------------------------------------------- | ------- |
| `feat`                                         | minor   |
| `fix`, `perf`, `refactor`, `docs`, `test`, ... | patch   |
| `BREAKING CHANGE:` footer                      | major   |

Rules:

- Use conventional commit messages (`type(scope): subject`). The scope is optional.
- Do **not** edit the `version` field in `package.json` or create release commits manually.
- Do **not** edit generated release notes or tags; semantic-release owns them.
- Describe breaking changes in the PR before implementation.

## Pull Request Process

Before submitting:

- `bun run build` succeeds.
- `bun run type-check` passes.
- `bun run lint` passes without warnings.
- `bun run test:ci` passes.
- JSDoc is updated on changed public symbols.
- README is updated when behavior or usage changes.
- `tests/exports.test.ts` is updated if the export surface changed.
- Commits follow the conventional format.
- The CLI still runs on both Node.js and Bun.

CI runs type-check, lint, build, tests, a smoke test of the built CLI, and a publishing dry-run on every push. A maintainer reviews the change; once approved and green, the PR is merged and the release pipeline takes over.

## License

By contributing to `create-js-pkg`, you agree that your contributions will be licensed under the [MIT License](LICENSE).
