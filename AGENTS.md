# AGENTS.md

Project instructions for any coding agent. Read this file first; load only the linked detail a task needs.

## Project

`create-js-pkg` is an interactive CLI that scaffolds JavaScript/TypeScript packages. It runs on **Node.js ≥ 22.13** and **Bun ≥ 1.4**. It composes a shipped base template with optional tool features (TypeScript, React, ESLint, test runners, Husky hooks, Semantic Release), optionally installs dependencies, and initializes Git.

## Ground rules

- **Bun only.** Use `bun install` / `bun run`; never add npm, pnpm, or Yarn lockfiles or scripts.
- **Dual runtime.** Every change must work on Node.js and Bun. No browser support.
- **Respect the boundaries.** Source in `src/`, tests in `tests/`, generated-project templates in `templates/`, generated bundle in `bin/` (git-ignored, never edit), human docs in `docs/`.
- **Functional API.** No classes or OOP wrappers; inject terminal I/O and runtime values instead of touching globals.
- **Isolated resources.** Wrap every third-party package and platform resource in `src/lib/` behind an application interface; see [`.agents/standards/dependencies.md`](.agents/standards/dependencies.md).
- **Exact public surface.** New runtime exports go in `src/index.ts` and `tests/exports.test.ts`; exported symbols get JSDoc.
- **Atomic commits.** One logical change per commit, with its tests. Each commit must build and pass the gates on its own. See `.agents/rules/git.md`.
- **Conventional Commits.** Never edit `package.json#version`, release tags, or generated release notes.
- **Finish green.** Run `bun run gate` before handing work back. Do not bypass hooks or lower coverage.

## Commands

| Task                     | Command                                                   |
| ------------------------ | --------------------------------------------------------- |
| Install                  | `bun install`                                             |
| Run from source          | `bun run dev`                                             |
| Type-check / lint / test | `bun run type-check` / `bun run lint` / `bun run test:ci` |
| End-to-end tests         | `bun run test:e2e`                                        |
| Generated-project E2E    | `bun run test:e2e:generated`                              |
| Build bundle             | `bun run build`                                           |
| All deterministic gates  | `bun run gate`                                            |
| Interactive commit       | `bun run commit`                                          |

## Harness map

| Load this                                                            | When                                                                                                       |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [`.agents/context/project.md`](.agents/context/project.md)           | Product scope, current state, and non-goals                                                                |
| [`.agents/context/architecture.md`](.agents/context/architecture.md) | Module map, flows, and where to change code                                                                |
| [`.agents/rules/`](.agents/rules/)                                   | Non-negotiable constraints                                                                                 |
| [`.agents/standards/`](.agents/standards/)                           | TypeScript, testing, CLI, and documentation conventions                                                    |
| [`.agents/skills/`](.agents/skills/)                                 | Repeatable procedures: `add-cli-option`, `develop-tool-setup`, `plan-feature`, `write-tests`, `prepare-pr` |
| [`.agents/agents/`](.agents/agents/)                                 | Role cards for delegated work                                                                              |
| [`.agents/gates/`](.agents/gates/)                                   | Deterministic checks and the gate runner                                                                   |
| [`docs/specs/`](docs/specs/)                                         | Feature specs and acceptance criteria                                                                      |
| [`docs/adr/`](docs/adr/)                                             | Architecture decisions and their rationale                                                                 |
| [`docs/`](docs/)                                                     | Human-facing documentation                                                                                 |

If a convention is missing or wrong, update the harness in the same change instead of inventing a local rule.
