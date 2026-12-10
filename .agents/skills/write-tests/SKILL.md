---
name: write-tests
description: Add or update Bun tests for create-js-pkg following the project's Better Specs structure, injected dependencies, and coverage expectations. Use when a change needs new or adjusted tests.
---

# Write tests

## Read first

- `.agents/rules/core.md`
- `.agents/standards/testing.md`
- `.agents/context/architecture.md`

## Steps

1. **Locate the module.** Find the source file under `src/` and open its mirror under `tests/`. Create the mirror if it does not exist.
2. **List the cases.** Write down the happy path, each optional-parameter combination, each thrown error, and the non-TTY/default path relevant to the module.
3. **Inject dependencies.** Pass a fake `CliIO`, explicit `process.versions`, a fake `env`, or a temporary `cwd`. Do not touch the real terminal, network, or user home.
4. **Structure the file.** Nest `describe` blocks as `when ...` and name `it` blocks after the observable result.
5. **Assert stable output.** Strip ANSI codes before comparing terminal output. Assert on fragments that do not depend on figlet art details.
6. **Clean up.** Use `mkdtemp` and `rm` for filesystem cases, with cleanup in `finally`.
7. **Check the surface.** If a public symbol changed, update `tests/exports.test.ts`.
8. **Run it.** `bun run test:ci`, then `bun run test` when coverage matters.

## Guardrails

- Do not add a test framework.
- Do not mock a module when a dependency can be injected.
- Do not skip or weaken an existing assertion to make a change pass.
- Do not assert on implementation details that the public contract does not promise.
