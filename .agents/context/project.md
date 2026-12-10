# Project context

## What it is

`create-js-pkg` is an interactive CLI published to npm that scaffolds JavaScript/TypeScript packages. Users run it with `npx`, `bunx`, `pnpm dlx`, or `yarn dlx`.

## Current state (1.0.0-next.1)

Scaffolding MVP:

- Renders an ASCII-art banner.
- Detects whether it runs on Node.js or Bun.
- Resolves the package name, description, author, package manager, install, and Git choices from flags, interactive prompts, or `--yes` defaults.
- Loads the `vanilla-js` template and builds a pure plan of files and commands.
- Supports `--dry-run`, target conflict checks, optional dependency installation, and optional `git init`.
- Generates ESM JavaScript with `node:test` tests and a Rollup build that works on both runtimes.

Future increments: more templates, TypeScript and legacy output options, and richer post-scaffold steps.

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
