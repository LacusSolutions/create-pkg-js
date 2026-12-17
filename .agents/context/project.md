# Project context

## What it is

`create-js-pkg` is an interactive CLI published to npm that scaffolds JavaScript/TypeScript packages. Users run it with `npx`, `bunx`, `pnpm dlx`, or `yarn dlx`.

## Current state (1.0.0-next.1)

Scaffolding MVP with composable tool setups:

- Renders an ASCII-art banner and detects whether it runs on Node.js or Bun.
- Resolves the package name, description, author, package manager, install, Git, and feature choices from flags, interactive prompts, or `--yes` defaults.
- Supports composable features grouped by categories: TypeScript, React, ESLint, unit-testing runners (Node test, Bun test, Vitest, Jest) with test placement, Husky with Commitlint/lint-staged/quality hook presets, and Semantic Release.
- Composes the `vanilla-js` base template with feature assets under `templates/features/` into a pure plan of files and commands, merging shared documents and rejecting conflicts.
- Supports `--dry-run`, target conflict checks, optional dependency installation, and optional `git init`.

Future increments: Vue support (using Vite), engine-floor reconciliation across tools, and richer post-scaffold steps.

## Audience

Developers starting a new JavaScript or TypeScript package who want a working project skeleton without hand-writing tooling configuration.

## Scope

In scope:

- One interactive flow from package name to a ready-to-install project.
- Node.js and Bun as first-class runtimes.
- Package-manager-aware instructions and defaults.
- Templates and generated files that match this repository's standards.

Out of scope:

- Browser support.
- Deno as a runtime. The package-manager detector can name Deno, but Deno is not a supported or tested runtime.
- OOP wrappers or a class-based API.
- Alternative test runners or package managers for this repository.
- Manual release management; semantic-release owns versions and changelogs.

## Quality bar

A change is done when it works on both runtimes, has tests for its behavior and error paths, keeps the public export surface exact, updates the affected documentation, and passes `bun run gate`.
