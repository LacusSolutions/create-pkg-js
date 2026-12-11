# 0001 — Functional core, adapters, and shipped templates

- **Status:** Accepted
- **Date:** 2026-12-10
- **Spec:** [Scaffolding MVP](../specs/0001-scaffolding-mvp.md)

## Context

The current CLI is a proof of concept. `src/cli.ts` parses arguments, detects the environment, prints, prompts, and formats output. Scaffolding adds filesystem writes, template rendering, dependency installation, and Git initialization. If those responsibilities land in `src/cli.ts`, the command becomes difficult to test and impossible to dry-run safely.

The generated project files also need a home. They can be embedded in the bundle, written programmatically, or shipped as template files.

## Decision

Split the scaffolding feature into a functional core and adapters:

- **Pure core:** package configuration and validation, template rendering, and plan building. These functions take data and return data.
- **Adapters:** a filesystem adapter and a command runner. Both are injected into the CLI, so tests use fakes and dry-runs never touch the disk.
- **Plan, then apply:** build a complete `ScaffoldPlan` (files and commands) before writing anything. Validate the target directory, then apply the plan. A dry-run prints the same plan and stops.
- **Shipped templates:** generated projects live in `templates/<name>/` with a `template.json` manifest. The manifest lists each source file, its target path, and whether it is rendered. Templates ship in the npm package through `package.json#files`.
- **No template engine dependency:** a small renderer replaces `{{key}}` placeholders and `{{json:key}}` for JSON-escaped values. The placeholder set is too small to justify EJS or Handlebars.
- **CLI stays the composition root:** `src/cli.ts` parses flags, collects configuration, loads the template, builds the plan, checks conflicts, and applies it.
- **Internals stay internal:** scaffolding modules are not added to `src/index.ts`; the package remains a CLI, not a library.

The module shape is:

```text
src/
├── cli.ts                  # composition root and terminal flow
├── paths.ts                # resolves the shipped template directory
├── lib/
│   ├── commands.ts         # injectable process runner
│   ├── filesystem.ts       # injectable filesystem access
│   └── ...                 # one interface + factory per external resource
└── scaffold/
    ├── config.ts           # PackageConfig, defaults, validation
    ├── prompts.ts          # interactive collection into PackageConfig
    ├── template.ts         # loads template.json and source files
    ├── render.ts           # placeholder rendering
    ├── plan.ts             # pure ScaffoldPlan builder
    └── apply.ts            # executes a plan through the adapters
```

## Consequences

- Tests can cover prompt decisions, rendering, planning, conflict handling, and application without writing to the real filesystem or spawning processes.
- Dry-run is a first-class path rather than a special case in the writer.
- Templates are editable without rebuilding TypeScript, but they become part of the published package and must pass the tarball gate.
- The number of modules grows. The split is justified by testability and by the number of I/O boundaries.
- A failed install or `git init` leaves the generated files in place. The MVP reports the failure; rollback is a future decision.
- Template paths are validated to stay inside the target directory. A malicious or broken manifest must not write outside it.

## Alternatives considered

- **Generate files programmatically.** Rejected: JSON, Rollup, README, and license files are easier to read and maintain as real files.
- **Embed templates in the bundle.** Rejected: editing a template would require a build, and the bundle would grow with every template.
- **Use a template engine.** Rejected: a handful of placeholders do not justify another runtime dependency.
- **Write directly from `cli.ts`.** Rejected: filesystem and process side effects would make the CLI hard to test and dry-run.
