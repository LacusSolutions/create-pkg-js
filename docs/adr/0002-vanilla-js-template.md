# 0002 — Vanilla JavaScript template with Rollup

- **Status:** Accepted
- **Date:** 2026-12-10
- **Spec:** [Scaffolding MVP](../specs/0001-scaffolding-mvp.md)

## Context

The first generated project should prove the scaffolding pipeline without committing to a large toolchain. It must run on Node.js and Bun from the same source, and it should use the package manager that invoked the CLI when that can be determined.

The current repository uses TypeScript, Rollup, ESLint, Prettier, Bun tests, semantic-release, and CI. Reproducing all of that in the first template would hide pipeline bugs behind toolchain configuration.

## Decision

Ship one template, `vanilla-js`, with these properties:

- **Vanilla JavaScript, ESM.** No TypeScript, Babel, or ES5 transpilation.
- **One source for both runtimes.** `src/index.js` uses standard ESM and exports `sayHi(name = 'World')`.
- **Simple Rollup config.** `rollup.config.js` bundles `src/index.js` to `dist/index.js` with a sourcemap, using only `rollup` itself.
- **Tests with `node:test`.** `tests/index.test.js` imports `node:test` and `node:assert/strict`. It runs under `node --test` and under `bun test`; the generated `test` script uses the runtime that created the project.
- **Package-manager aware.** The CLI resolves the package manager in this order: `--package-manager`, the invoking package manager, then the runtime default (`bun` on Bun, `npm` on Node). The generated README and next-step output use that manager.
- **Fixed MIT license.** The template writes an MIT `LICENSE` with the current year and the author, falling back to the package name. License selection is a later increment.
- **Small file set.** `package.json`, `rollup.config.js`, `src/index.js`, `tests/index.test.js`, `README.md`, `LICENSE`, and `.gitignore`.

## Consequences

- The first template is small enough to review and fast to generate.
- The same `src/` and `tests/` files work on both runtimes; only the `test` script differs in `package.json`.
- TypeScript, ESLint, Prettier, CI, publishing, and additional templates are explicitly out of scope for the MVP. They can be added as new templates or template options without changing the CLI architecture.
- The published package must include `templates/`, so the package gate must verify the template manifest as well as `bin/index.mjs`.
- The generated project depends on Rollup at build time. `npm install`, `bun install`, `pnpm install`, or `yarn install` provides it.

## Alternatives considered

- **TypeScript template.** Deferred: it adds a compiler, tsconfig choices, and type-check scripts before the generation pipeline is proven.
- **Reproduce this repository's toolchain.** Deferred: too much generated configuration and too many failure points for the first slice.
- **Programmatic file generation.** Rejected in [ADR 0001](0001-scaffolding-architecture.md).
- **Use a cross-runtime third-party test runner.** Rejected: `node:test` is built in, needs no dependency, and works on both runtimes.
