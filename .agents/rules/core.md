# Core rules

Hard constraints. If a change cannot satisfy one, stop and raise the conflict instead of bending the rule.

## Toolchain

- Use **Bun only** for installs, scripts, and tests. Never add `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, or npm/pnpm/Yarn scripts.
- Change dependencies only through `bun add` / `bun remove` so `bun.lock` stays authoritative.
- CI uses Node.js 26 and the latest Bun. Local development assumes Bun ≥ 1.4 and Node.js ≥ 24.

## Runtime

- The CLI must run on Node.js ≥ 20.17 and Bun ≥ 1.1.
- Use `node:`-prefixed built-ins. No browser APIs and no Deno-only APIs.
- Keep the Bun relaunch path in `src/bin.ts`: `bunx` may start the CLI under Node.js first.

## Code

- Source lives in `src/`; tests live in `tests/`; generated-project templates live in `templates/`. Never put tests under `src/`.
- Never edit `bin/` or `tests/__coverage__/`; both are generated.
- Prefer functional, composable code. No classes or OOP wrappers around the API.
- Inject terminal I/O, filesystem, command runner, `process.versions`, environment variables, and `cwd` rather than reading globals inside logic.
- Keep `scaffold/config`, `scaffold/render`, `scaffold/paths`, and `scaffold/plan` pure; all effects belong in `scaffold/apply` or the adapters.
- Use the root `eslint.config.mjs`. Do not add package-level ESLint or Prettier configs.
- Keep the export surface exact: update `src/index.ts` and `tests/exports.test.ts` together.

## Tests

- Use Bun's runner (`bun:test`). Do not add Jest, Vitest, or another framework.
- Every behavior change needs a test. Cover error paths, non-TTY behavior, and the no-argument path.
- Never skip, weaken, or delete a failing test to get a green run. Fix the cause.
- Keep coverage high; review `tests/__coverage__/` after `bun run test`.

## Git and release

- Use Conventional Commits. Never bypass a hook with `--no-verify`.
- Never edit `package.json#version`, release tags, or generated release notes; semantic-release owns them.
- Never commit secrets, `bin/`, coverage output, or editor files.

## Security

- Never interpolate untrusted input into shell commands. Spawn processes with argument arrays.
- Treat package names, paths, and user input as untrusted; validate before using them in commands or filesystem operations.
