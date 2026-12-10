# Testing

## Runner

Tests use Bun's built-in runner (`bun:test`). Do not add Jest, Vitest, or another framework.

```bash
bun run test      # LCOV coverage in tests/__coverage__/
bun run test:ci   # No coverage, used by the gate and CI
```

## Layout

One test file per source module, under `tests/`, named `<module>.test.ts`:

```text
tests/
├── args.test.ts
├── banner.test.ts
├── cli.test.ts
├── environment.test.ts
└── exports.test.ts
```

Tests never live under `src/` and are never published.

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
- Use `mkdtemp` and `rm` from `node:fs/promises` for filesystem cases, with cleanup in `finally`.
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
