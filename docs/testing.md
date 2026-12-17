# Testing

## Runner

Tests use Bun's built-in runner (`bun:test`). Do not add Jest, Vitest, or another framework.

```bash
bun run test             # LCOV coverage in tests/__coverage__/
bun run test:ci          # No coverage, used by the gate and CI
bun run test:e2e         # Offline end-to-end suite only
bun run test:e2e:generated # Real install/build/lint/test tier (network required)
```

## Layout

One test file per source module, under `tests/`, named `<module>.test.ts`, plus the end-to-end suite under `tests/e2e/`:

```text
tests/
├── e2e/
│   ├── helpers/
│   │   ├── cli-snapshot.ts
│   │   ├── combinations.ts
│   │   ├── dry-run-validation.ts
│   │   ├── dry-run-worker.ts
│   │   ├── expectations.ts
│   │   ├── generated-projects.ts
│   │   ├── golden-cases.ts
│   │   ├── golden.ts
│   │   ├── matrix-filesystem.ts
│   │   ├── matrix-selection.ts
│   │   ├── matrix-validation.ts
│   │   ├── matrix-worker.ts
│   │   ├── offline-fetch.mjs
│   │   ├── process.ts
│   │   ├── pty.ts
│   │   ├── syntax.ts
│   │   ├── update-golden.ts
│   │   └── worker-pool.ts
│   ├── cli-process.test.ts
│   ├── determinism.test.ts
│   ├── dry-run-parity.test.ts
│   ├── feature-matrix.test.ts
│   ├── generated-projects.e2e.ts
│   ├── golden-projects.test.ts
│   ├── interactive-process.test.ts
│   ├── invalid-matrix.test.ts
│   ├── matrix-selection.test.ts
│   ├── metadata.test.ts
│   └── syntax.test.ts
├── helpers/
│   └── fakes.ts
├── lib/
│   ├── argument-parser.test.ts
│   ├── ascii-art.test.ts
│   ├── colors.test.ts
│   ├── commands.test.ts
│   ├── filesystem.test.ts
│   ├── glob.test.ts
│   ├── logger.test.ts
│   ├── npm-registry.test.ts
│   ├── package-manager-detection.test.ts
│   ├── prompts.test.ts
│   ├── spinner.test.ts
│   ├── tasks.test.ts
│   └── terminal.test.ts
├── scaffold/
│   ├── apply.test.ts
│   ├── config.test.ts
│   ├── plan.test.ts
│   ├── prompts.test.ts
│   ├── render.test.ts
│   └── template.test.ts
├── args.test.ts
├── banner.test.ts
├── cli.test.ts
├── environment.test.ts
├── exports.test.ts
├── package-manager.test.ts
└── version.test.ts
```

The end-to-end fixture layout inside `tests/e2e/`:

```text
tests/e2e/
├── fixtures/
│   └── golden/
│       └── <case-id>.json          # complete expected project trees
├── helpers/
│   ├── cli-snapshot.ts
│   ├── combinations.ts
│   ├── dry-run-validation.ts
│   ├── dry-run-worker.ts
│   ├── expectations.ts
│   ├── generated-projects.ts
│   ├── golden-cases.ts
│   ├── golden.ts
│   ├── matrix-filesystem.ts
│   ├── matrix-selection.ts
│   ├── matrix-validation.ts
│   ├── matrix-worker.ts
│   ├── offline-fetch.mjs
│   ├── process.ts
│   ├── pty.ts
│   ├── syntax.ts
│   ├── update-golden.ts
│   └── worker-pool.ts
├── cli-process.test.ts
├── determinism.test.ts
├── dry-run-parity.test.ts
├── feature-matrix.test.ts
├── generated-projects.e2e.ts
├── golden-projects.test.ts
├── interactive-process.test.ts
├── invalid-matrix.test.ts
├── matrix-selection.test.ts
├── metadata.test.ts
└── syntax.test.ts
```

Tests never live under `src/` and are never published. `tests/helpers/fakes.ts` provides `createFakeIO`, `createFakeFileSystem`, and `createFakeCommandRunner`; prefer them over mocking modules.

## End-to-end suite

`tests/e2e/` exercises the full CLI from feature flags to interactive prompts:

- `feature-matrix.test.ts` enumerates every valid feature combination (19,110 selections across TypeScript, React versions, ESLint presets, test runners and placements, Git, Husky hook presets, Semantic Release, and package managers). Each case runs twice through `run()` with the real templates loaded into an isolated in-memory filesystem — once with CLI flags and `--yes`, once with fully interactive prompt answers — and asserts the generated project matches the independent feature rules and that both modes produce identical files, commands, and output. Worker threads shard the matrix by package manager (and optional environment shard); the test can take tens of seconds but avoids spawning a process per combination.
- `invalid-matrix.test.ts` enumerates invalid CLI states — conflicting flags, conflicting runners, prerequisite and private-package violations, invalid option values, missing values, unknown options, multiple positionals, and non-interactive prompting without `--yes` — and asserts each rejects with its exact message before writing files, creating the target, or spawning commands.
- `dry-run-parity.test.ts` runs the reduced feature-presence matrix (1,560 default-variant combinations) through both apply and `--dry-run`, asserting the dry-run plan lists the same files and commands in order while writing nothing and spawning no processes.
- `golden-projects.test.ts` compares 12 canonical projects byte-for-byte against complete JSON fixtures under `tests/e2e/fixtures/golden/<case-id>.json`, covering every package manager, test runner, placement, ESLint preset, JavaScript/TypeScript, React classic/automatic, Husky hook mix, and Semantic Release. Intentional template or output changes are refreshed with `bun run test:e2e:update-golden` and reviewed as a diff before committing.
- `determinism.test.ts` runs every golden combination twice to assert identical files, output, and commands, then verifies inline `--option=value`, short flags, reordered flags, target-last placement, and explicit `--no-*` negatives converge on the same project.
- `metadata.test.ts` covers scoped package names, whitespace/duplicate keywords, author formats, empty metadata, and target-directory name normalization (accents, spaces, and leading/trailing separators).
- `matrix-selection.test.ts` covers parsing and validation of `E2E_MATRIX_*` filters, shards, and worker caps, plus ordered selection behavior.
- `cli-process.test.ts` builds `bin/index.mjs` once and spawns the published bundle with both Node.js and Bun. It verifies help, rich combinations with real `git init`, runtime defaults, Bun relaunch when launched through `bunx` on Node.js, dry-run, install commands through PATH shims, and error paths. A preload module stubs the npm registry so tests never depend on the network, and global Git configuration is isolated to a temporary empty file. The PATH-shim install check is POSIX-only and skipped on Windows.
- `interactive-process.test.ts` drives the real prompts through a POSIX pseudo-terminal (`script`) with keyboard input for confirms, selects, multiselects, text editing, and package-name retries. It covers fully interactive runs on both Bun and Node.js, partially pre-answered runs, validation retries for package name and author, Ctrl+C cancellation, Husky multiselect without ESLint, taken-name rename and keep-private paths, Semantic Release rejection for private packages, and non-interactive rejection. The PTY helper waits for terminal output to settle between input chunks, keeps timeouts configurable, and captures exit codes through a shell sentinel for both util-linux and BSD `script`. This file is skipped on Windows, where `script` is unavailable.
- `syntax.test.ts` and the matrix validation parse every distinct generated `.js`/`.mjs`/`.cjs`/`.jsx`/`.ts`/`.tsx` output with the TypeScript compiler and validate generated JSON configs, caching by contents so the exhaustive matrix checks syntax without multiplying parse work.
- `generated-projects.e2e.ts` is the opt-in real-execution tier (`bun run test:e2e:generated`, also a dedicated CI job) that scaffolds the 12 golden combinations into temporary directories, installs dependencies with the selected package manager, then runs real `build`, `type-check`, `lint`, `test`, and sampled `test:coverage` scripts. It asserts `dist/` and coverage artifacts, and exercises `prepare`/Husky installation for one hooks project. It needs network access and `npm`, `bun`, `pnpm`, and `yarn` on `PATH`.

The matrix uses the project's own adapter boundary (`run()` with injected filesystem, commands, and terminal I/O) so exhaustive coverage stays fast; the process tests cover binary bootstrap, real filesystem and process effects, and terminal behavior on both runtimes.

## Matrix filtering and sharding

The offline feature matrix and dry-run parity tests read optional environment variables for debugging and CI parallelization:

| Variable                     | Example    | Effect                                                                                       |
| ---------------------------- | ---------- | -------------------------------------------------------------------------------------------- |
| `E2E_MATRIX_PACKAGE_MANAGER` | `bun,pnpm` | Comma-separated package-manager subset; values must be `bun`, `npm`, `pnpm`, or `yarn`.      |
| `E2E_MATRIX_SHARD`           | `0/2`      | Keeps combinations whose post-filter index modulo count equals index (`0 <= index < count`). |
| `E2E_MATRIX_WORKERS`         | `4`        | Positive cap on local worker threads (default `8`, still bounded by CPU parallelism).        |

Examples:

```bash
E2E_MATRIX_PACKAGE_MANAGER=bun E2E_MATRIX_WORKERS=4 bun test tests/e2e/feature-matrix.test.ts
E2E_MATRIX_SHARD=0/2 bun test tests/e2e/dry-run-parity.test.ts
```

Invalid values fail fast with an actionable error. The feature matrix enumerates all 19,110 combinations for its invariant check regardless of filters; only execution is scoped. The dry-run matrix applies the same selection to its 1,560 feature-presence combinations.

The exhaustive matrix dominates local gate time (around a minute on a 12-core Linux machine); the generated-project tier takes a few minutes because it installs real dependencies. CI keeps the OS test matrix at a 20-minute timeout and the generated job at 25 minutes. If the matrix outgrows the budget, shard it across CI jobs with the variables above or move it to a separate required job rather than trimming coverage.

## Cross-platform CI

The `test` CI job runs `bun run test:ci` on Ubuntu, macOS, and Windows with `fail-fast: false`. POSIX-only tests (`interactive-process.test.ts` and the PATH-shim install check in `cli-process.test.ts`) are explicitly skipped on Windows; the generated-project execution job runs on Ubuntu with npm, Bun, pnpm, and Yarn available.

## Structure

Follow the Better Specs pattern: nested `describe` blocks titled `when ...`, and `it` blocks that describe the observable result.

```typescript
import { describe, expect, it } from 'bun:test';

import { parseArgs } from '../src/args';

describe('parseArgs', () => {
  describe('when a name is given', () => {
    it('captures the value', () => {
      expect(parseArgs(['--name', 'Ada'])).toEqual({ help: false, name: 'Ada' });
    });
  });

  describe('when the name option has no value', () => {
    it('rejects a missing value', () => {
      expect(() => parseArgs(['--name'])).toThrow('Missing value for --name');
    });
  });
});
```

## Isolation

- Pass a fake `CliIO`; never touch `process.stdin`, `process.stdout`, or the real prompt.
- Inject `process.versions`, environment variables, and `cwd` when testing detection.
- Use `createFakeFileSystem` and `createFakeCommandRunner` for scaffolding units, and assert on their recorded operations and calls.
- Use `mkdtemp` and `rm` from `node:fs/promises` for real filesystem integration cases, with cleanup in `finally`.
- For generated projects, assert on rendered contents, not on the real `templates/` directory mutating.
- Strip ANSI escape codes with `stripVTControlCharacters` before asserting terminal output.
- Assert on stable fragments of the banner, not exact figlet art that changes with the font.

## What to cover

- The happy path and the no-argument default.
- Every optional-parameter combination.
- Every thrown error and its message.
- Non-TTY behavior.
- The public export surface in `tests/exports.test.ts`.

## Coverage

`bun run test` writes LCOV output to `tests/__coverage__/`. Keep coverage high; a change that adds untested branches is not done. Coverage output is git-ignored and must never be committed.

## Checklist for a new test

- One test file per module.
- Nested `when ...` descriptions.
- Dependencies injected instead of mocked globals.
- Error paths covered.
- Filesystem cases clean up after themselves.
- ANSI codes stripped before output assertions.
- `tests/exports.test.ts` updated if the public surface changed.
- `bun run gate` passes.
