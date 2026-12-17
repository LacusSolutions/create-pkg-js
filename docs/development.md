# Development

## Prerequisites

- **Bun** 1.4 or newer — package management, tests, and local runs.
- **Node.js** 24 or newer — needed to run `semantic-release` locally; CI uses Node 26.
- **Git** — version control.

The project is managed with Bun. Use `bun install` and `bun run <script>`; do not introduce npm, pnpm, or Yarn lockfiles or scripts.

## Installation

```bash
git clone https://github.com/LacusSolutions/create-pkg-js.git
cd create-pkg-js
bun install
```

## Scripts

```bash
bun run dev          # Run the CLI from TypeScript source
bun run build        # Bundle the CLI into bin/index.mjs
bun run type-check   # TypeScript without emitting files
bun run lint         # ESLint + Prettier
bun run lint:fix     # ESLint + Prettier with auto-fix
bun run test         # Tests with LCOV coverage in tests/__coverage__/
bun run test:ci      # Tests without coverage
bun run test:e2e     # End-to-end suite only
bun run test:e2e:generated # Real install/build/test tier (network required)
bun run gate         # Every deterministic gate
bun run commit       # Interactive conventional-commit prompt
```

Maintainers and CI only:

```bash
bun run prepack      # Rebuild bin/ before publishing
bun run release      # Run semantic-release (Node 24+)
```

## Deterministic gates

`bun run gate` runs the checks in `.agents/gates/run.mjs` in order and stops at the first failure: harness consistency, type-check, lint, tests, build, runtime smoke test, and package contents. Pass gate IDs to run a subset:

```bash
bun run gate lint test
bun .agents/gates/run.mjs --list
```

CI mirrors these checks in `.github/workflows/ci.yml`. See [`.agents/gates/README.md`](../.agents/gates/README.md) for the catalog.

## Specs and decisions

Feature behavior is agreed in [`docs/specs/`](specs/) and architecture decisions are recorded in [`docs/adr/`](adr/) before implementation. The workflow lives in `.agents/skills/plan-feature/SKILL.md`. Keep the spec, ADR, architecture guide, and README aligned when behavior changes.

## Git hooks

Husky installs three hooks:

- **pre-commit** — `lint-staged` runs `eslint --fix` on staged code and Markdown files.
- **commit-msg** — `commitlint` validates the conventional-commit format.
- **pre-push** — runs the harness check, `bun run type-check`, and `bun run test`.

Fix the reported problem instead of bypassing a hook with `--no-verify`.

## Repository layout

```text
create-js-pkg/
├── .agents/               # Agent harness: rules, standards, context, skills, roles, gates
├── .github/workflows/     # CI and release workflows
├── .husky/                # Git hooks
├── docs/                  # Human documentation (this directory)
│   ├── adr/               # Architecture decision records
│   └── specs/             # Feature specs and acceptance criteria
├── src/                   # TypeScript source
├── templates/             # Generated project templates
├── tests/                 # Bun tests, mirrored per module
├── AGENTS.md              # Agent entrypoint and index
├── CLAUDE.md              # Claude Code shim: imports AGENTS.md
├── rollup.config.mjs      # Single-file Rollup configuration
├── .releaserc             # semantic-release configuration
└── package.json
```

Guidelines:

- Source lives under `src/`; the built CLI goes to `bin/` and is never committed.
- Tests live under `tests/` with the `.test.ts` extension, never under `src/`.
- Use the root `eslint.config.mjs`; do not add package-level ESLint or Prettier configs.
- Agent-facing rules live in `.agents/`; human-facing guides live in `docs/`.

## Build and publish

Rollup bundles `src/bin.ts` into `bin/index.mjs` as ESM with a sourcemap, shebang, license banner, and executable bit. Runtime dependencies and Node.js built-ins stay external. The published package contains `bin/`, `templates/`, `README.md`, and `LICENSE`; `docs/` and `.agents/` are not shipped.

## Harness

`AGENTS.md` is the short index for coding agents. `CLAUDE.md` contains only `@AGENTS.md`, so any agent can use the same instructions. Rules, standards, context, skills, role cards, and gates live in `.agents/`. Keep the harness and the docs in sync when a convention changes.

If another coding tool needs its own root file, make it a one-line shim that imports `AGENTS.md`. Do not add a tool-specific rules, skills, or commands directory.
