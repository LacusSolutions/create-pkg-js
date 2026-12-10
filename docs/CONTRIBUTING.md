# Contributing to `create-js-pkg`

Thanks for improving the project. This page is the entry point; the linked guides carry the detail.

## Quick start

1. Install **Bun 1.4+**, **Node.js 24+**, and Git.
2. Clone and install:

   ```bash
   git clone https://github.com/LacusSolutions/create-pkg-js.git
   cd create-pkg-js
   bun install
   ```

3. Run the CLI from source with `bun run dev`.
4. Skim [architecture.md](architecture.md) before changing behavior.

## What we are looking for

- Bug fixes in argument parsing, runtime detection, or package-manager detection.
- New interactive flows and scaffolding steps, with tests and documentation.
- Documentation improvements in examples, guides, and JSDoc.
- Tests for edge cases, non-TTY behavior, and error paths.
- Tooling improvements to the build, lint, or CI setup.

## What we are not looking for

- Browser support. This is a Node.js/Bun CLI and must stay that way.
- Deno as a supported runtime. The detector can name Deno, but the CLI is not documented or tested on it.
- OOP wrappers or classes around the functional API.
- Alternative test runners or package managers for this repository.
- Breaking changes to the public API without prior discussion in an issue.

## Workflow

1. Branch from the current integration branch. While `1.0.0` is pre-release, that is `next`; after the stable release, it is `main`.

   ```bash
   git checkout -b feat/your-feature-name
   ```

2. Make the change:
   - Keep the CLI working on both Node.js and Bun.
   - Add or update JSDoc on every touched public symbol.
   - Add tests for new behavior and error paths.
   - Update the README when user-visible behavior changes.

3. Validate before opening a pull request:

   ```bash
   bun run gate
   ```

4. Commit atomically with the conventional format. One commit should contain one logical change, keep behavior and its tests together, and pass the gates on its own:

   ```bash
   git add src/scaffold/plan.ts tests/scaffold/plan.test.ts
   bun run commit
   # or
   git commit -m "feat: add package scaffolding flow"
   ```

5. Push and open a pull request against the branch you started from.

## Pull-request checklist

- `bun run gate` passes.
- New behavior has tests, including error paths and non-TTY behavior.
- Public exports are updated in `src/index.ts` and `tests/exports.test.ts`.
- README or `docs/` updated for user-visible changes.
- No generated files (`bin/`, coverage) or secrets staged.
- Commits are atomic, pass the gates individually, and follow the conventional format.
- The CLI still runs on Node.js and Bun.

## Guides

- [Development](development.md) — prerequisites, scripts, hooks, gates, and repository layout.
- [Architecture](architecture.md) — modules, runtime flow, build, and release.
- [Testing](testing.md) — runner, structure, isolation, and coverage.
- [Releasing](releasing.md) — branches, semantic-release, and commit types.
- [Feature specs](specs/) — goals, contracts, and acceptance criteria.
- [Architecture decisions](adr/) — context, decisions, and rejected alternatives.
- [TypeScript, testing, CLI, and documentation standards](../.agents/standards/) — canonical conventions shared by humans and agents.

Automation and agent instructions are indexed in [`AGENTS.md`](../AGENTS.md).

## License

By contributing to `create-js-pkg`, you agree that your contributions will be licensed under the [MIT License](../LICENSE).
