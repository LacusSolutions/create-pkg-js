# Project context

## What it is

`create-js-pkg` is an interactive CLI published to npm that scaffolds JavaScript/TypeScript packages. Users run it with `npx`, `bunx`, `pnpm dlx`, or `yarn dlx`.

## Current state (1.0.0-next.1)

Proof of concept:

- Renders an ASCII-art banner.
- Detects whether it runs on Node.js or Bun.
- Detects the package manager that invoked it and prints the matching command.
- Accepts a name through `--name` or an interactive prompt.
- Falls back to `World` when stdin is not a TTY, so it runs unattended in scripts and CI.

Scaffolding is the next milestone. Do not document or implement scaffolding as if it already exists.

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
