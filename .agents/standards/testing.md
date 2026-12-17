# Testing standards

## Runner and layout

- Use Bun's built-in runner: `import { describe, expect, it } from 'bun:test'`.
- One test file per source module, named `<module>.test.ts` under `tests/`.
- End-to-end matrix and process tests live under `tests/e2e/` with their helpers in `tests/e2e/helpers/`; see [`docs/testing.md`](../../docs/testing.md).
- Tests run on Ubuntu, macOS, and Windows in CI; gate POSIX-only checks with an explicit platform skip and normalize paths with `node:path`.
- Keep tests out of `src/` and out of the published package.

## Structure

Follow the Better Specs pattern: nested `describe` blocks titled `when ...`, and `it` blocks that state the observable result.

```typescript
import { describe, expect, it } from 'bun:test';

import { parseArgs } from '../src/args';

describe('parseArgs', () => {
  describe('when the name option has no value', () => {
    it('rejects a missing value', () => {
      expect(() => parseArgs(['--name'])).toThrow('Missing value for --name');
    });
  });
});
```

## Isolation

- Inject `CliIO` instead of touching `process.stdin`, `process.stdout`, or `console`.
- Inject `process.versions`, environment variables, and `cwd` when testing detection logic.
- Never let a test prompt interactively. Use a fake `promptName` that resolves or rejects.
- Use `mkdtemp` + `rm` from `node:fs/promises` for filesystem cases, and clean up in `finally`.
- Strip ANSI escape codes with `stripVTControlCharacters` before asserting terminal output.

## Coverage

- Cover the happy path, every optional-parameter combination, and every thrown error.
- Cover non-TTY behavior and the default path with no arguments.
- Update `tests/exports.test.ts` whenever the public surface changes.
- Run `bun run test` for coverage and inspect `tests/__coverage__/`; run `bun run test:ci` for the gate.

## What not to do

- Do not add Jest, Vitest, or another runner.
- Do not mock modules when injecting a dependency is simpler.
- Do not assert on figlet art or colors in ways that break when the terminal or font changes; assert on stable fragments.
- Do not weaken a test to make a failing implementation pass.
