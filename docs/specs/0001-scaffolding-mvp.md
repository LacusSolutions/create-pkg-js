# 0001 — Scaffolding MVP

- **Status:** Accepted
- **Date:** 2026-12-10
- **Decisions:** [ADR 0001](../adr/0001-scaffolding-architecture.md), [ADR 0002](../adr/0002-vanilla-js-template.md)

## Summary

Turn the proof-of-concept CLI into a working scaffolder for a vanilla JavaScript package. The user runs `create-js-pkg <directory>`, answers a short set of prompts (or passes flags), and receives a buildable package with Rollup, a `sayHi` export, a test, a README, an MIT license, and a `.gitignore`. The CLI then initializes Git and installs dependencies with the invoking package manager.

## Goals

- Generate the `vanilla-js` template into a new or empty directory.
- Collect configuration interactively and through flags.
- Resolve the package manager from the flag, the invoking package manager, or the runtime default.
- Refuse non-empty targets before writing anything.
- Support a dry-run that prints the planned files and commands.
- Keep the generated source identical for Node.js and Bun.
- Keep filesystem and process side effects behind injectable adapters.

## Non-goals

- TypeScript, Babel, or ES5 output in the generated project.
- ESLint, Prettier, CI, semantic-release, or publishing setup in the generated project.
- More than one template, or a `--template` flag.
- License selection beyond MIT.
- Overwriting or merging into a non-empty directory.
- Rollback after a failed install or `git init`.
- Publishing the generated package.

## CLI contract

```text
Usage: create-js-pkg [directory] [options]
```

The positional `directory` is the target project directory. When omitted, it defaults to the current working directory (`.`).

| Option                            | Behavior                                      |
| --------------------------------- | --------------------------------------------- |
| `-n, --name <name>`               | npm package name                              |
| `-d, --description <text>`        | package description                           |
| `-a, --author <name>`             | author used in `package.json` and the license |
| `-p, --package-manager <manager>` | `bun`, `npm`, `pnpm`, or `yarn`               |
| `-y, --yes`                       | accept defaults and skip every prompt         |
| `--dry-run`                       | print the plan and write nothing              |
| `--no-install`                    | skip dependency installation                  |
| `--no-git`                        | skip `git init`                               |
| `-h, --help`                      | print usage and exit                          |

Value options accept both `--option value` and `--option=value`. Unknown options, missing values, more than one positional directory, and unsupported package managers are errors.

### Defaults

| Value           | Default                                                                  |
| --------------- | ------------------------------------------------------------------------ |
| Package name    | `--name`, else prompt suggested from the target directory, else required |
| Description     | `A JavaScript package.`                                                  |
| Author          | empty string                                                             |
| License         | `MIT`                                                                    |
| Package manager | `--package-manager`, else detected, else runtime default                 |
| Install         | enabled unless `--no-install`                                            |
| Git init        | enabled unless `--no-git`                                                |
| Target          | the positional directory, else the current working directory             |

### Name and directory resolution

- The target directory resolves against the current working directory and defaults to `.`.
- The target must not be an existing file, and an existing directory must be empty.
- The package name comes from `--name` when given. Otherwise the name prompt suggests the deepest target directory segment, lowercased and normalized to an npm-safe name: `foo/Bar Baz` suggests `bar-baz`.
- Names are validated as npm package names: lowercase, URL-safe, at most 214 characters, with optional `@scope/`.
- In an interactive run the suggestion is the prompt's default; `--yes` accepts it directly. A non-interactive run without `--yes` fails.

### Prompts

Prompts run only for values that flags did not provide and only when `--yes` is absent. The order is:

1. Package name, unless `--name` was given, with the normalized directory segment as the default.
2. Description.
3. Author.
4. Package manager, with the detected manager selected.
5. Whether to install dependencies.
6. Whether to initialize Git.

Before continuing past the name, the CLI checks it against the npm registry. When the name is already taken, it explains that using the name is allowed but publishing under it is not, recommends a scoped `@scope/` name, and offers to keep the name with `"private": true` or try another name. With `--yes`, the project is kept and marked private automatically.

`--yes` skips the prompts and uses the defaults. A non-interactive run without `--yes` fails with an actionable message instead of guessing. A non-interactive run with `--yes` uses the directory-derived name; if normalization leaves nothing usable, it fails with an actionable message.

### Package manager resolution

Resolution order:

1. The `--package-manager` flag.
2. The package manager that invoked the CLI (`npm_config_user_agent`, then lockfile detection).
3. The runtime default: `bun` on Bun, `npm` on Node.js.

Detected agents are normalized: `pnpm@6` and `pnpm-rush` become `pnpm`, `yarn@berry` becomes `yarn`. Deno and unknown agents fall through to the runtime default.

The generated README and next-step output use the resolved manager. Dependency installation runs `<manager> install`.

## Generated project

```text
<directory>/
├── .gitignore
├── LICENSE
├── README.md
├── package.json
├── rollup.config.js
├── src/
│   └── index.js
└── tests/
    └── index.test.js
```

### `package.json`

- `name`, `version` (`0.1.0`), `description`, `author`, `license` (`MIT`).
- `private` is set to `true` when the chosen name is already taken on npm and the user keeps it.
- `"type": "module"`.
- `main`, `module`, and `exports` point to `./dist/index.js`.
- `files` contains `dist`.
- `scripts.build` is `rollup --config`.
- `scripts.test` is `bun test` when the project was generated by Bun, `node --test` when generated by Node.js.
- `devDependencies.rollup` provides the build.
- `engines` documents Node.js and Bun support.

### `src/index.js`

```javascript
/**
 * Greets someone.
 *
 * @param {string} [name='World'] Person or thing to greet. Default is `'World'`
 * @returns {string} Greeting message.
 */
export function sayHi(name = 'World') {
  return `Hello, ${name}!`;
}
```

The same file is generated for both runtimes.

### `rollup.config.js`

```javascript
import { defineConfig } from 'rollup';

export default defineConfig({
  input: 'src/index.js',
  output: {
    file: 'dist/index.js',
    format: 'es',
    sourcemap: true,
  },
});
```

No TypeScript plugin, Babel, or ES5 output.

### Tests

`tests/index.test.js` uses `node:test` and `node:assert/strict`, so the same file runs under `node --test` and `bun test`. It covers the default name and an explicit name.

### README, license, and ignore file

- `README.md` documents install, build, test, and usage of `sayHi` with the resolved package manager.
- `LICENSE` is the MIT text with the current year and `author || package name`.
- `.gitignore` ignores `node_modules/`, `dist/`, coverage output, logs, and editor files.

## Target directory and conflicts

Before writing:

- A missing path is created.
- An empty directory is used.
- A path that exists and is not a directory is an error.
- A directory with any entry is an error. The message names the directory and tells the user to choose an empty target.

The same check runs during `--dry-run`. A conflict is an error even in a dry-run; the plan is not applied.

## Dry run

`--dry-run` prints:

- the resolved target directory;
- every planned file, in manifest order;
- every planned command (`git init`, `<manager> install`).

It writes no files and runs no commands. It does not create the target directory.

## Apply

When not a dry-run:

1. Create the target directory, including parents.
2. Write every file, creating parent directories as needed.
3. Run `git init` in the target when Git is enabled.
4. Run `<manager> install` in the target when installation is enabled.
5. Print the target and the next steps: `cd <directory>`, `<manager> run build`, and the test command.

Commands inherit the terminal so package-manager and Git output stays visible. A failing command fails the CLI and leaves already-written files in place.

## Errors

Errors are thrown as `Error` with actionable messages and are printed by the executable as `create-js-pkg: <message>`. The CLI exits non-zero.

Covered errors:

- unknown option or missing option value;
- invalid package name;
- unsupported package manager;
- missing name in non-interactive mode;
- target exists and is not a directory;
- target directory is not empty;
- template manifest missing, malformed, or pointing outside the target;
- template file missing;
- filesystem or command failure.

## Acceptance criteria

- `bun run gate` passes.
- `create-js-pkg --help` documents every flag above.
- `create-js-pkg demo --yes --no-install --no-git` creates the expected tree in `demo/`.
- `create-js-pkg --name demo --dry-run` prints files and commands and writes nothing.
- A taken name prints the scoped-name warning and, with `--yes`, writes `"private": true`.
- Running against a non-empty directory fails before writing.
- `--no-install --no-git` produces a plan with no commands.
- Generated `tests/index.test.js` passes with both `node --test` and `bun test`.
- After installing dependencies, `npm run build` or `bun run build` produces `dist/index.js`.
- The built CLI still starts on Node.js and Bun.

## Future increments

- TypeScript template and template selection.
- ESLint/Prettier and CI generation.
- License selection.
- `--force` or merge strategies for non-empty targets.
- Rollback on partial failure.
- Scoped-package directory conventions.
