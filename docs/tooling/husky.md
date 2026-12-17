# Husky setup

- **Slug:** `husky`
- **Status:** `designed`
- **Kind:** git-hook
- **Requires:** core package scaffold with Git initialization enabled (`git: true`) and shared-document merge support for `package.json`, `README.md`, and Git hooks
- **Conflicts with:** `--no-git`, `--no-husky`; features that contribute hooks require this setup (see Relations)
- **Last verified:** 2026-12-17

## Purpose

Selecting this setup configures the generated package to use [Husky](https://typicode.github.io/husky/) for Git hooks:

- `package.json` gains `husky` as a dev dependency and a `prepare` script so hooks are installed after every dependency install.
- A follow-up multi-select prompt suggests hook scripts to configure: Commitlint for `commit-msg`, lint-staged for `pre-commit` (offered only when a linter such as ESLint is enabled), and pre-push quality checks that run the available quality scripts (`type-check`, `lint`, `test`).
- The generated project ships scripts for the three most commonly used hooks — `.husky/pre-commit`, `.husky/commit-msg`, and `.husky/pre-push`. Hooks left unconfigured receive a placeholder that prints a skip message and exits 0; hooks configured through the follow-up prompt receive real commands.
- Selecting lint-staged or Commitlint in the follow-up enables those features and shares this single Husky installation; their dossiers own their tool configs and exact hook commands. Selecting quality checks renders the pre-push hook from the existing package scripts without adding new scripts.
- `README.md` gains a short "Git hooks" section with activation and opt-out instructions.

When the follow-up prompt is dismissed or `--yes` is used without hook flags, Husky alone does not run tests, lint, or any other command: the default hooks are deliberate no-ops that print a message and exit 0. Selecting lint-staged or Commitlint later requires Husky and adds their commands through the shared hook contribution model; selecting those setups alone is not possible.

When this setup is not selected, the generated project is byte-for-byte identical to the output without it.

Out of scope: choosing or configuring lint-staged or Commitlint internals (separate dossiers), lint-staged globs, Commitlint rules, a combined `check` script, generating hook commands for TypeScript/ESLint/React/Vue beyond the derived pre-push quality lines, running hooks during scaffolding, custom user hook editing, Husky v4-era config, `pinst`, Yarn-specific `postinstall` scripts, and installing `.husky/_` files into the template tree (Husky generates them at install time).

No runtime modules are added in this session because the composable-feature contract does not exist yet. This dossier is the implementation handoff for that contract.

## References

Official documentation and package metadata checked on 2026-12-17:

- [Husky — Get started](https://typicode.github.io/husky/get-started.html) — `husky init` writes `"prepare": "husky"`, creates a `pre-commit` script, and installs wrappers; the default generated hook runs `<package-manager> test`, which this setup intentionally replaces with placeholders (see [Open questions](#open-questions)).
- [Husky — How To](https://typicode.github.io/husky/how-to.html) — adding hooks by creating files in `.husky/`, skipping hooks with `HUSKY=0` or `--no-verify`, CI/Docker behavior, the `prepare` script caveat for production/omitted dev dependencies, Yarn's documented `postinstall` + `pinst` workaround, POSIX shell requirement for hook scripts, and manual setup steps.
- [Husky — Troubleshoot](https://typicode.github.io/husky/troubleshoot.html) — hook naming, `core.hooksPath` pointing to `.husky/_`, and Git version requirement (above 2.9).
- [Husky package metadata](https://registry.npmjs.org/husky) — `latest` is `9.1.7`, published 2024-11-18; `engines.node >=18`; no runtime dependencies; ESM package with `exports: "./index.js"` and `bin: { "husky": "bin.js" }`.
- [Husky `index.js`](https://github.com/typicode/husky/blob/main/index.js) and [`bin.js`](https://github.com/typicode/husky/blob/main/bin.js) — behavior verified from source: the install command checks `HUSKY=0`, rejects paths containing `..`, requires `.git` in the project root, runs `git config core.hooksPath <dir>/_`, writes `.husky/_/h` plus wrapper shims for the 14 client-side hooks, and writes `.husky/_/.gitignore` containing `*`. Returning `.git can't be found` or `HUSKY=0 skip install` exits 0. The wrapper runs hook scripts with `sh -e`, so hook files do not need the executable bit. `husky init` writes the `<package-manager> test` pre-commit script.
- [Git hooks documentation](https://git-scm.com/docs/githooks) — hook names and `commit-msg` receiving the message file path as `$1`.
- [npm scripts documentation](https://docs.npmjs.com/cli/v10/using-npm/scripts#prepare-and-prepublish) — `prepare` runs on local install and publish; published tarball consumers do not run the package's `prepare`.

Versions verified against the npm registry on 2026-12-17 and in throwaway projects on Node.js 26.15.0, Bun 1.4.5, npm 11.21.3, pnpm 11.5.2, and Yarn 1.22.22:

| Package | Version checked | Notes                                                                                                                                                                                                                        |
| ------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `husky` | `9.1.7`         | Latest stable on npm; no beta/next tag published. Zero runtime dependencies; `engines.node >=18`. Satisfies the generated package's `engines.node >=20.17.0` and `engines.bun >=1.1.0`. Range `^9.1.7` stays below Husky 10. |

Verified behaviors:

- `bun install`, `npm install`, `pnpm install`, and `yarn install` on a fresh Git repository with `"prepare": "husky"` all ran `husky`, set `core.hooksPath=.husky/_`, and created `.husky/_/` including the generated `.gitignore` (`*`).
- `bun install` and `npm install` without a `.git` directory ran the `prepare` script (`husky`) as a no-op that exits 0 and prints `.git can't be found`. The design still rejects Husky when Git is disabled (see [Prompts](#prompts)), so users never receive an inactive hook setup.
- The generated package's declared floors (Node.js 20.17, Bun 1.1) are above Husky's declared Node.js floor (`>=18`). Bun 1.4.5 and Node.js 26.15.0 were exercised; Husky uses only Node built-ins and the `git` CLI.
- Yarn 1.22.22 ran `prepare` despite Husky's documentation stating Yarn does not support it. Yarn Berry was not available for verification; see [Edge cases](#edge-cases) for the documented caveat and why `postinstall` is not emitted.

Constraints:

- Husky 9 hook files are plain POSIX shell. Do not add the legacy `#!/usr/bin/env sh` + `. "$(dirname -- "$0")/_/husky.sh"` header: Husky 9.1.7 warns that it is deprecated and it will fail in Husky 10.0.0. The `^9.1.7` range prevents an automatic major upgrade.
- Husky's install command requires a `.git` directory in the project root. The scaffold plan must keep `git init` before `<manager> install` so `prepare` can configure `core.hooksPath` during the same scaffolding run.
- Hook scripts must be POSIX-compliant (no bash-only syntax) so Windows users with Git's shell can run them.

## Prompts

| Id              | Type        | Message                                                                                        | Options / default                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Shown when                                                                                                                                                               | `--yes` value | Flag                     |
| --------------- | ----------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | ------------------------ |
| `husky.enabled` | confirm     | `Use Husky for Git hooks?` (the word `Husky` is emphasized bold-cyan)                          | default `false`                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | interactive, without `--yes`, when neither `--husky` nor `--no-husky` is given and no `--husky-hooks` is given, and `git` is enabled (see below)                         | `false`       | `--husky` / `--no-husky` |
| `husky.hooks`   | multiselect | `Which Git hook scripts should be configured?` (the words `Git hook` are emphasized bold-cyan) | Optional multi-select; none selected by default. Options: `Validate commit messages with Commitlint` → `commitlint` (adds Commitlint to `.husky/commit-msg`); `Lint staged files with lint-staged` → `lint-staged` (adds lint-staged to `.husky/pre-commit`, offered only when a linter feature such as ESLint is enabled); `Run quality checks before pushing` → `quality` (adds available quality scripts to `.husky/pre-push`). Unselected hooks keep their placeholder scripts. | `husky.enabled` is true, interactive, without `--yes`; already-enabled dependent tool flags are preselected and fixed (see below); skipped when `--husky-hooks` is given | `[]` (none)   | `--husky-hooks <list>`   |

- **Prompt order and Git dependency:** Git must be resolved before `husky.enabled`. The current flow asks Git last, after tooling questions; wrap-up must move the Git prompt ahead of Husky (or before the tooling prompts group) and update the ordering recorded in the other dossiers. Proposed order: `package name` → `typescript.enabled` → framework prompts → `eslint.enabled`/`eslint.preset` → `git` → `husky.enabled` → `husky.hooks` → `description` → `keywords` → `author` → `package manager` → `install`. `husky.hooks` runs after the framework, TypeScript, and ESLint prompts so the lint-staged option's linter gate and the quality-check commands use resolved answers. When `git` is false, `husky.enabled` is forced false and neither Husky prompt is shown; when `--husky` is given with `--no-git`, generation fails with `Conflicting options: --husky and --no-git`. `husky.enabled` is also forced true (without prompting) when a feature that requires Husky is enabled (lint-staged, Commitlint) or when `--husky-hooks` is given; an explicit `--no-husky` combined with such a feature or flag is an error, for example `Conflicting options: --no-husky and --lint-staged`.
- **`husky.hooks` follow-up:** the multi-select is optional and defaults to none selected, keeping the placeholder hooks. Selecting `commitlint` enables the Commitlint feature (`commitlint.enabled = true`); selecting `lint-staged` enables the lint-staged feature (`lint-staged.enabled = true`); selecting `quality` sets the Husky quality-check hook flag. The follow-up is the interactive entry point for these hook tools, so their own dossiers should not ask a second enable question; any tool-specific questions they need (for example lint-staged globs or Commitlint config) may still follow. When lint-staged or Commitlint is already enabled by its own flag, its option is preselected and cannot be deselected here; an explicit negative flag for that tool conflicts (`Conflicting options: --no-lint-staged and --husky-hooks lint-staged` style, reconciled with those dossiers).
- **Lint-staged linter gate:** the `lint-staged` option is offered only when a linter feature is enabled (currently `eslint.enabled`; a future linter feature extends the same predicate). With `--husky-hooks lint-staged` and no linter enabled, generation fails with `Git hook script "lint-staged" requires a linter feature (for example --eslint)`. ESLint runs earlier in the prompt order, so interactive users can enable it before this question.
- **Quality checks derivation:** the `quality` option does not prompt for commands. It renders `.husky/pre-push` with one line per available quality script in the fixed order: `{{packageManager}} run type-check` when `typescript.enabled`, `{{packageManager}} run lint` when `eslint.enabled`, and `{{packageManager}} run test` always. No new package.json scripts are created; the lines consume the scripts contributed by the base template, TypeScript, and ESLint setups (including framework overrides such as Vue's `vue-tsc`-backed `type-check` script). Husky's `sh -e` wrapper stops the hook at the first failing command.
- **Default false:** preserves the current default scaffold and `--yes` output. Husky is opt-in through the prompt, `--husky`, `--husky-hooks`, or a dependent feature.
- **Flag rules:** no short aliases; `--husky` and `--no-husky` take no value. Passing both `--husky` and `--no-husky` is an error (`Conflicting options: --husky and --no-husky`), not last-one-wins. `--no-husky` takes precedence over implication only when no dependent feature requires Husky; otherwise the dependent-feature flag conflict applies. `--husky-hooks` takes a comma-separated list of closed values from `lint-staged`, `commitlint`, `quality` (for example `--husky-hooks commitlint,quality`); it implies `husky.enabled = true`, conflicts with `--no-husky` (`Conflicting options: --no-husky and --husky-hooks`) and with `--no-git` (`Conflicting options: --husky-hooks and --no-git`), and ignores empty tokens while rejecting unknown tokens with `Unsupported Husky hook script "<value>". Expected one of: lint-staged, commitlint, quality`. A missing value is the standard missing-value error. Duplicate values collapse.
- **No other questions:** hook names and placeholder text are fixed; lint-staged and Commitlint provide their own configuration prompts in their dossiers. There is no prompt for hook timing or arbitrary hook commands.
- **Derived values:** the three default hook files and `prepare` follow `husky.enabled`; the generated README section follows `husky.enabled`; the hook presets follow `husky.hooks` (and the corresponding tool enabled flags); the pre-push quality lines follow `husky.hooks` plus `typescript.enabled` and `eslint.enabled`; hook commands for lint-staged and Commitlint follow their dossiers' contributions.

## Package changes

### Dependencies

| Package | Range    | Field             | Reason                                                                                                                                                                                                                              | Condition       |
| ------- | -------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `husky` | `^9.1.7` | `devDependencies` | Provides the `husky` CLI that configures `core.hooksPath` and the `.husky/_` wrappers from the `prepare` script. Zero runtime dependencies. Caret accepts 9.x fixes and stays below 10.0.0, which drops the legacy `husky.sh` shim. | `husky.enabled` |

`lint-staged`, `@commitlint/cli`, and `@commitlint/config-conventional` are not declared here; their dossiers own those dependencies. When lint-staged or Commitlint is enabled through the follow-up prompt or their own flags, Husky is shared once and its dependency entry collapses to a single `husky ^9.1.7`. The quality-check hook adds no dependency and no new package.json script; it invokes the existing `type-check`, `lint`, and `test` scripts when their features are enabled.

### package.json fields and scripts

| Field or script   | Value     | Merge rule                                                                                                                                                                                  | Condition       |
| ----------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `scripts.prepare` | `"husky"` | Add key. Error if another feature defines `prepare` with a different command (`Conflicting package.json field "scripts.prepare"`). Identical `"husky"` contributions collapse to one entry. | `husky.enabled` |
| `devDependencies` | `husky`   | Merge keyed by package. Error if another feature declares `husky` with a different range (`Conflicting dependency "husky"`). Identical ranges collapse to one entry.                        | `husky.enabled` |
| Other fields      | Unchanged | `type`, `exports`, `files`, `main`, `module`, `types`, `scripts.build`, `scripts.test`, `engines` are untouched. The hook scripts live in `.husky/`, not in `scripts`.                      | always          |

The generated JSON must keep deterministic formatting and key order so snapshots and dry-run comparisons are stable.

Yarn uses the same `prepare: "husky"` value as every other package manager. No `postinstall`, `prepack`/`postpack`, or `pinst` entries are added (see [Edge cases](#edge-cases)).

## Files and templates

| Target              | Source or content                                           | Variant condition | Rendered                               | Notes                                                                                                   |
| ------------------- | ----------------------------------------------------------- | ----------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `.husky/pre-commit` | Placeholder line (content below) by default                 | `husky.enabled`   | Yes, through the Git-hook contribution | Replaced by lint-staged's contributed lines when `lint-staged` is selected; placeholder kept otherwise. |
| `.husky/commit-msg` | Placeholder line (content below) by default                 | `husky.enabled`   | Yes, through the Git-hook contribution | Replaced by Commitlint's contributed lines when `commitlint` is selected; placeholder kept otherwise.   |
| `.husky/pre-push`   | Placeholder line or derived quality-check lines (below)     | `husky.enabled`   | Yes, through the Git-hook contribution | Replaced by derived quality-check lines when `quality` is selected; placeholder kept otherwise.         |
| `README.md`         | Structured "Git hooks" section contribution (content below) | `husky.enabled`   | Yes, through the README contribution   | Added between Scripts and License; never text-patched.                                                  |

No `.husky/_` files are in the scaffold plan; Husky creates them at install time from `prepare`. No root `.gitignore` change is required because `.husky/_/.gitignore` contains `*` and ignores the generated directory.

### Default hook placeholders

Generated content when no other feature contributes to that hook (each file is a single newline-terminated POSIX shell line; no shebang, no `husky.sh` sourcing):

```sh
# .husky/pre-commit
echo "No pre-commit hook defined. Skipping..."
```

```sh
# .husky/commit-msg
echo "No commit-msg hook defined. Skipping..."
```

```sh
# .husky/pre-push
echo "No pre-push hook defined. Skipping..."
```

- The comment lines above document the file names and are not part of the rendered file.
- `echo` exits 0, so unconfigured hooks never block a commit or push.
- Files are written as regular text files; Husky's `h` wrapper executes them through `sh -e`, so no executable bit is required (this repository's committed `.husky/pre-commit` is also mode 644). File system adapters need no mode argument.
- The placeholder mechanism is intentional and was chosen over copying `husky init`'s `<package-manager> test` pre-commit hook: placeholder hooks make the selected hooks visible without imposing slow test runs on every commit, and leave hook ownership to lint-staged/Commitlint or the user.

### Follow-up hook presets

When `husky.hooks` selects `quality`, Husky contributes the available quality-check lines to `.husky/pre-push`, replacing its placeholder. The lines are derived from the resolved feature answers in this fixed order, using the resolved package manager:

```sh
{{packageManager}} run type-check   # only when typescript.enabled
{{packageManager}} run lint         # only when eslint.enabled
{{packageManager}} run test         # always
```

- The `#` comments above document the conditions and are not part of the rendered file. A project with only the base setup renders just `{{packageManager}} run test`; TypeScript + ESLint + quality renders all three lines in that order.
- Script names come from the existing feature contributions (`test` from the base template, `type-check` from TypeScript or a framework variant such as Vue, `lint` from ESLint). Husky does not create or redefine these scripts; if a script is absent, its line is not rendered.
- Each line is a complete POSIX shell command; Husky's wrapper runs the file with `sh -e`, so a failing check aborts the push.
- The `lint-staged`, `commitlint`, and `quality` presets map to distinct hooks (`pre-commit`, `commit-msg`, `pre-push`), so selecting all three composes without conflict and produces one real hook file per hook. Exact `lint-staged` and `commitlint` command lines are owned by their dossiers and must use the same package-manager invocation convention (for example `<packageManager> exec`/`x`, rendered from closed values, with `"$1"` quoted for commit-msg).

### Exactly one winner

- Each hook name maps to one logical target `.husky/<hook>` rendered by the Husky feature from structured hook contributions. A hook name appears in the generated tree at most once.
- Husky contributes its placeholder lines with `placeholder: true`. When any non-placeholder contribution exists for the same hook, placeholders for that hook are dropped and all real contributions are rendered in the deterministic feature order fixed at wrap-up. When no real contribution exists, the placeholder line is rendered.
- Husky always contributes placeholders for `pre-commit`, `commit-msg`, and `pre-push` when enabled, so those three files always exist. Other hook files are emitted only when a feature contributes them (or the user creates them manually after generation).
- The template resolver must produce exactly one file per hook target; a second writer for the same `.husky/<hook>` path is a configuration error, never a silent overwrite.

### README section

The base README template exposes structured sections; Husky contributes:

```markdown
## Git hooks

This project uses [Husky](https://typicode.github.io/husky/) for Git hooks. Run `{{packageManager}} install` (or `{{packageManager}} run prepare`) after cloning to activate them. Set `HUSKY=0` to skip installing or running hooks in CI or Docker.
```

- The section is added after `Scripts` and before `License`; section order and duplicate-section conflicts are enforced by the README merge.
- The package manager token uses the resolved `packageManager` value, matching the base README's install and scripts wording.
- The section does not enumerate hook commands: placeholders and contributor commands are visible in `.husky/`, and listing them in README would require patching it whenever a hook contributor is added.
- If the base README template cannot expose mergeable sections, the composable-feature contract must make the section list a structured field before this setup is implemented.

## Shared-document contributions

- **package.json:** Keyed contributions for `devDependencies.husky` and `scripts.prepare` as listed above. Conflicts fail with the field or package name and both values, for example `Conflicting package.json field "scripts.prepare"` or `Conflicting dependency "husky"`. Identical contributions collapse to one entry. `scripts.prepare` is a new key; no other feature may replace it with a different command.
- **.gitignore:** No contribution. Husky's `prepare` creates `.husky/_/.gitignore` containing `*` at install time; the generated tree before install has no `.husky/_`. If the user declines install, no generated files need ignoring.
- **Git hooks:** Husky owns the `.husky/` hook directory and the only writer for `.husky/<hook>` files. Features contribute structured hook declarations `{ featureId, hook, lines, placeholder }`:
  - `hook` must be one of the 14 client-side hook names Husky 9.1.7 wires: `applypatch-msg`, `commit-msg`, `post-applypatch`, `post-checkout`, `post-commit`, `post-merge`, `post-rewrite`, `pre-applypatch`, `pre-auto-gc`, `pre-commit`, `pre-merge-commit`, `pre-push`, `pre-rebase`, `prepare-commit-msg`. Unknown names fail with `Unsupported Git hook "<name>"`; paths are always derived from the closed allowlist (`.husky/<hook>`), never from user input.
  - `lines` are complete, newline-free POSIX shell command lines rendered from closed typed feature code or templates over resolved config values (for example the closed package-manager enum). User-provided text is never interpolated into hook scripts.
  - Merge: if a hook has any non-placeholder contribution, its placeholder is dropped and the real lines render in the fixed feature order agreed during wrap-up; otherwise the placeholder renders. The `husky.hooks` presets use the same mechanism: `lint-staged` contributes to `pre-commit`, `commitlint` to `commit-msg`, and Husky's `quality` preset to `pre-push` (the quality lines are derived from enabled scripts and rendered before any other pre-push contributor unless wrap-up fixes a different order). Multiple real contributions to the same hook concatenate in that order. A feature cannot remove or override another feature's non-placeholder command; attempting to do so fails with `Conflicting Git hook "<hook>"`. Duplicate identical lines from the same feature are a configuration error (`Conflicting Git hook "<hook>" from feature "<featureId>"`).
  - Features contributing a non-placeholder hook must declare a requirement on `husky`; a contribution while `husky.enabled` is false fails with `Feature "<featureId>" contributes Git hook "<hook>" without Husky`.
  - Hook command lines that invoke package-manager tooling or scripts render the closed package-manager value and existing script names; user-provided text is never interpolated. The `quality` preset renders `type-check`, `lint`, and `test` lines only for scripts whose features are enabled.
  - Files are rendered with LF line endings and exactly one trailing newline; no shebang or `husky.sh` header is ever generated.
- **lint-staged:** No `lint-staged` field or config is contributed by Husky. The lint-staged dossier owns the `lint-staged` configuration field and contributes its command to `.husky/pre-commit` instead of Husky's placeholder when the option is selected in `husky.hooks` or enabled by its own flag. Its option is offered only when a linter feature is enabled (currently ESLint); its dependency and scripts merge separately; a conflicting `lint-staged` value produces `Conflicting package.json field "lint-staged"`.
- **Build config:** No contribution. Husky does not touch `rollup.config.js` or any framework build configuration.
- **Test setup:** No contribution to package.json scripts or test configuration. Placeholder hooks are no-ops; the optional `quality` pre-push hook consumes the existing `scripts.test` through the package manager when selected, as well as `scripts.type-check` and `scripts.lint` when those features are enabled. No test-runner feature is affected; a future test-hook contributor could add lines through the Git-hook contribution model.
- **README:** Contribute the structured "Git hooks" section described above. A duplicate or conflicting section fails with `Conflicting README section "Git hooks"`; section ordering is enforced by the README merger.

## Relations and ordering

- **Requires:** the core package scaffold, Git initialization (`git: true`), and shared-document merge support for `package.json` scripts/devDependencies, README sections, and Git hooks. It does not require TypeScript, ESLint, a framework, or a build change.
- **Implications:** selecting `lint-staged` in `husky.hooks` enables the lint-staged feature (and requires a linter feature, currently ESLint); selecting `commitlint` enables Commitlint; either implies and shares this feature's single `husky` dependency, `prepare` script, and `.husky/` directory. Their dossiers contribute their hook lines through the structured Git-hook contribution; they must not add a second `husky` dependency, a second `prepare` entry, or write `.husky/*` files directly. Selecting `quality` contributes Husky-owned pre-push lines from the existing quality scripts.
- **Conflicts:** `--husky` with `--no-husky`; `--husky` or `--husky-hooks` with `--no-git`; `--husky-hooks` with `--no-husky`; a dependent feature with `--no-husky` (`Conflicting options: --no-husky and --<feature>`); `--husky-hooks lint-staged` without a linter feature; unknown `--husky-hooks` value; any other feature defining `scripts.prepare`, declaring a different `husky` range, writing `.husky/*`, or defining the `lint-staged` field differently.
- **TypeScript interaction:** none beyond consuming `scripts.type-check` in the optional `quality` pre-push hook when `typescript.enabled`. TypeScript adds no hook or `prepare` contribution. If another hook feature wants to run `type-check`, it consumes the existing script; Husky does not add it.
- **ESLint interaction:** none beyond the lint-staged option's linter gate and consuming `scripts.lint` in the optional `quality` pre-push hook when `eslint.enabled`. ESLint adds no hook or `prepare` contribution. The future lint-staged dossier may call `eslint --fix` on staged files; Husky only renders the hook line it contributes and never rewrites `eslint.config.mjs`.
- **React / Vue interaction:** none. React and Vue add no hook or `prepare` contribution; with TypeScript they contribute `scripts.type-check` (Vue uses `vue-tsc`) and with ESLint they participate in the lint-staged globs owned by that dossier. A future lint-staged dossier must include `.jsx`/`.tsx`/`.vue` globs when those features are enabled; Husky does not choose globs.
- **Prompt order:** `git` must be resolved before `husky.enabled`, and `husky.hooks` follows `husky.enabled` after the TypeScript, framework, and ESLint prompts; see [Prompts](#prompts). Wrap-up reconciles the moved Git prompt and the follow-up prompt with the orders recorded in the TypeScript, ESLint, React, and Vue dossiers.
- **Derived values:** `prepare`, the `husky` dependency, the three default hook files, and the README "Git hooks" section follow `husky.enabled`; hook preset selection follows `husky.hooks`; pre-push quality lines follow `husky.hooks`, `typescript.enabled`, and `eslint.enabled`; hook content for a given hook follows the structured contributions from all enabled features.

## Commands and post-install

- No scaffold-time command is added. The command sequence stays `git init` (when enabled) followed by `<manager> install` (when enabled). Keeping `git init` before install is mandatory: Husky's install checks for `.git` in the project root.
- Files are written before commands, so `.husky/pre-commit`, `.husky/commit-msg`, `.husky/pre-push` (placeholders or selected hook commands), and `package.json` with `"prepare": "husky"` exist before install runs `prepare`. Selected follow-up presets that enable lint-staged or Commitlint contribute their dependencies and config through their own features; the quality preset adds no commands or dependencies to the scaffold plan.
- Hook execution during commits/pushes:
  - The placeholder hooks print their skip message and exit 0.
  - With `quality` selected, `.husky/pre-push` runs the available quality scripts in order through the selected package manager (`type-check`, `lint`, `test`); the existing `scripts.*` entries are invoked as-is, including framework variants such as Vue's `type-check`.
  - With `lint-staged` or `commitlint` selected, their contributed commands run as defined in their dossiers; Husky's `sh -e` wrapper stops the hook on the first failing command.
- During `<manager> install`, the package manager runs the `prepare` lifecycle script:
  - It runs `husky`, which checks `HUSKY=0`, verifies `.git`, runs `git config core.hooksPath .husky/_`, and creates `.husky/_/` with the `h` wrapper, shims for the 14 hooks, `husky.sh` deprecation message, and `.gitignore` containing `*`.
  - This was verified to happen on `bun install`, `npm install`, `pnpm install`, and Yarn 1.22.22 `yarn install`.
  - `.husky/_` files are generated output, not part of the scaffold plan, and are ignored by Git through their own `.gitignore`.
- `HUSKY=0` makes `husky` print `HUSKY=0 skip install` and exit 0 without configuring hooks; it also makes the hook wrapper skip running the hook script. This is the documented CI/Docker opt-out.
- If install is declined (`--no-install`), files and the `prepare` script are still written, but hooks are inactive: `core.hooksPath` is unset and `.husky/_` is absent. The user must run `<manager> install` or `<manager> run prepare` later; the README documents this. Next-step output should mention running `<manager> install` (or `<manager> run prepare`) to activate hooks when Husky is enabled and install was declined. This is a CLI output change deferred to wrap-up.
- If Git is declined or unavailable, Husky is not allowed: explicit `--husky --no-git` fails with `Conflicting options: --husky and --no-git`, and interactive runs do not offer Husky when Git is false. There is no dormant Husky setup.
- Dry-run lists `.husky/pre-commit`, `.husky/commit-msg`, `.husky/pre-push`, and the other changed files (including any tool files contributed by enabled follow-up presets), plus the normal commands (`git init`, `<manager> install`); it must not spawn `husky`, create `.husky/_`, or write files. With `--husky --yes --no-install` (Git enabled), the plan contains only the `git init` command; dry-run still spawns nothing. With `--husky-hooks quality --no-install`, dry-run shows the derived pre-push lines if the plan renders file contents.
- Next-step output should also remind that hooks activate when install runs (no extra command needed when install is enabled). Deferred to wrap-up with the README and next-step changes.

## Edge cases

- **`--yes`, explicit flags, and non-TTY:** `--yes` alone leaves Husky disabled and preserves current output. `--husky --yes` enables Husky with the three placeholder hooks (the `husky.hooks` `--yes` value is empty) and Git enabled by `--yes` defaults. `--no-husky --yes` disables it. `--husky-hooks <list> --yes` implies Husky, skips both Husky prompts, and enables the selected hook presets. `--husky --no-husky` errors with `Conflicting options: --husky and --no-husky`. `--husky-hooks` with `--no-husky` errors with `Conflicting options: --no-husky and --husky-hooks`. `--husky --no-git` (with or without `--yes`) errors with `Conflicting options: --husky and --no-git`; `--husky-hooks` with `--no-git` errors with `Conflicting options: --husky-hooks and --no-git`; `--husky --yes --no-install --no-git` therefore fails rather than producing an inactive hook setup. `--husky-hooks lint-staged` without a linter enabled (no `--eslint` in a non-interactive run) fails with `Git hook script "lint-staged" requires a linter feature (for example --eslint)`. `--husky-hooks foo` fails with `Unsupported Husky hook script "foo". Expected one of: lint-staged, commitlint, quality`. A non-TTY run without `--yes` retains the existing actionable error; a non-TTY run with `--yes` and `--husky` or `--husky-hooks` works with no prompts. A non-TTY run with `--husky --yes --no-install` requires no interactive input and (in real execution) still plans `git init`; tests use fake command runners.
- **Follow-up prompt combinations:** interactive `husky.enabled = true` shows `husky.hooks`; choosing none keeps placeholders. Choosing `commitlint` or `lint-staged` enables the corresponding tool feature (lint-staged only offered when ESLint or another linter is enabled) and replaces that hook's placeholder; choosing `quality` replaces the pre-push placeholder with the derived quality lines. A dependent tool flag given before the prompt (for example `--commitlint`) preselects and fixes that option; `--husky-hooks` skips the prompt entirely. Selecting all three presets on a TypeScript + ESLint project produces real `pre-commit`, `commit-msg`, and `pre-push` scripts and one shared `husky` dependency and `prepare` script.
- **Quality scripts when features are disabled:** with `quality` selected on a base JavaScript project (no TypeScript, no ESLint), `.husky/pre-push` renders only `{{packageManager}} run test`; adding TypeScript adds the `type-check` line before it and adding ESLint adds the `lint` line between `type-check` and `test`. The hook never invents a script name that the selected features do not contribute; if a future feature renames a script, wrap-up must update the mapping in one place.
- **Dependencies not installed:** generated files are valid; the `prepare` script and hook files exist, but hooks are inactive until the user installs dependencies or runs `<manager> run prepare`. `husky` is declared explicitly so no peer-resolution assumption is needed.
- **Git declined or unavailable:** generation is rejected when Husky is enabled (see [Prompts](#prompts)); no files are written and no `husky` install attempts run. If `git` is available but the user declines initialization, interactive runs skip the Husky prompt and force `husky.enabled = false`; if `--husky` was passed explicitly, the run fails with the conflict error. If Husky is enabled and Git initialization fails during apply (for example `git init` fails), the existing apply error propagates before install; no special Husky fallback is added.
- **Module system and package manager differences:** the generated package is ESM, and Husky 9.1.7 is ESM with no dependencies. `prepare: "husky"` is used for npm, pnpm, Bun, and Yarn. Yarn's documentation says Yarn does not support `prepare` and recommends `postinstall: "husky"` plus `pinst` prepack/postpack when publishing; this dossier deliberately does not emit `postinstall` because it would run for consumers of a published package (where `husky` is unavailable as a devDependency and the install could fail) and `pinst` adds an extra dependency and publish-step caution. Yarn 1.22.22 was verified to run `prepare` locally; Yarn Berry users should follow the Husky Yarn caveat from the documentation or run `yarn run prepare` manually after cloning. Hook placeholders are POSIX shell and work with Git's bundled `sh` on Windows. Future hook contributors that invoke package-manager commands must render them from the resolved package manager (or a documented portable command) and quote `$1` where needed (for example commit-msg).
- **Hook placeholders and follow-up composition:** placeholders are dropped only for hooks with a real contributor. `lint-staged` replaces the pre-commit placeholder, `commitlint` replaces the commit-msg placeholder, and `quality` replaces the pre-push placeholder; unselected hooks keep their placeholders. This gives one Husky installation and one hook file per hook when presets combine, matching the shared-Husky constraint. A feature that contributes a hook command while Husky is disabled fails with the documented error instead of creating orphan hook files. Selecting `lint-staged` while ESLint is disabled is rejected in interactive runs (option not offered) and by flag validation; enabling ESLint in the same run before the prompt makes it available.
- **Nested repository / existing hooks path:** Husky checks for `.git` in the project root, so generating inside a parent repository without local `git init` is rejected by this feature (`--no-git` conflict). Husky's install runs `git config core.hooksPath .husky/_`, replacing any existing local hooks path; the generated project is a fresh repository, so there is no prior configuration to preserve. Re-running install is idempotent.
- **Production/CI install without dev dependencies:** `prepare: "husky"` is the chosen official value, so a CI or deployment install that omits devDependencies (`--omit=dev`) and also invokes `prepare` may fail with `husky: command not found` before `HUSKY=0` can short-circuit. `HUSKY=0` only skips an installed Husky binary. Documented mitigation: install dev dependencies in CI (normal for this project), or use the Husky "How To" fallback (`husky || true` / `.husky/install.mjs`) if the user's deployment requires omit-dev. This setup does not generate those alternatives.
- **Publishing and Git dependencies:** npm/pnpm/bun run `prepare` during publish in the development repository, where `.git` exists; this merely configures local hooks and does not change packed contents. Consumers installing the published npm tarball do not run the package's `prepare`. Installing the package as a Git dependency may run `prepare` without a package-local `.git`; Husky exits 0 and prints `.git can't be found`, so the install is not blocked.
- **Husky version drift:** Husky 10 is not published (latest is 9.1.7). Hook files intentionally avoid the deprecated `husky.sh` sourcing header that will fail in v10. `^9.1.7` keeps the installed range below 10; recheck hook format and `.husky/_` behavior when v10 ships, and consider whether a v10 migration is needed.
- **Conflicting or missing features:** lint-staged/Commitlint require Husky and must resolve to this shared feature; selecting either with `--no-husky` errors. `quality` only composes lines for scripts contributed by enabled features and never adds missing scripts; lint-staged gating follows the resolved linter-feature predicate (currently ESLint). No other current dossier contributes `.gitignore`, build config, test setup, or `scripts.prepare` changes that conflict with Husky.

## Acceptance criteria

- **Minimal generated project:** `create-js-pkg demo --husky --yes --no-install` (Git enabled by the `--yes` default) produces `.husky/pre-commit`, `.husky/commit-msg`, and `.husky/pre-push` containing exactly the placeholder `echo "No <hook> hook defined. Skipping..."` lines, `package.json` with `scripts.prepare = "husky"` and a single `devDependencies.husky = "^9.1.7"`, no `scripts.test`/`scripts.build` changes, no `.husky/_` files in the plan, and a `README.md` with the "Git hooks" section documenting `<manager> install` / `<manager> run prepare` and `HUSKY=0`. No other new files are generated.
- **Default stays unchanged:** `create-js-pkg demo --yes --no-install` and `create-js-pkg demo --no-husky --yes --no-install` produce exactly the current vanilla JavaScript tree, scripts, and `package.json`, with no `.husky/` directory and no `prepare` script.
- **Follow-up hook presets:** `create-js-pkg demo --husky --yes --no-install --husky-hooks quality` produces `.husky/pre-push` containing `<manager> run test` (base project) or, with `--typescript --eslint`, `<manager> run type-check`, `<manager> run lint`, and `<manager> run test` in that order; pre-commit and commit-msg remain placeholders. `--husky-hooks commitlint` enables the Commitlint feature and replaces the commit-msg placeholder with its contributed command; `--husky-hooks lint-staged` with `--eslint` enables lint-staged and replaces the pre-commit placeholder; without a linter it fails with `Git hook script "lint-staged" requires a linter feature (for example --eslint)`. `--husky-hooks` implies Husky and conflicts with `--no-husky` and `--no-git` as documented.
- **Git conflict and prompt gating:** `create-js-pkg demo --husky --yes --no-install --no-git` fails with `Conflicting options: --husky and --no-git` before writing files. `--husky --no-husky` fails with `Conflicting options: --husky and --no-husky`. In interactive mode with Git declined, neither Husky prompt is shown and `husky.enabled` stays false; with Git accepted, `--yes`/default prompt answers leave Husky disabled unless the user confirms or passes `--husky`/`--husky-hooks`. The `husky.hooks` multi-select is shown only after Husky is enabled, offers `lint-staged` only when a linter is enabled, and defaults to no selections (placeholders).
- **Generated project works:** after install with Git initialized in a real target, `git config --local core.hooksPath` is `.husky/_`, `.husky/_/h` exists, and committing or pushing runs the configured hook (placeholder message allowing the action, or quality checks stopping the push on the first failure). After `--no-install`, running `<manager> run prepare` (after install) or installing dependencies activates hooks; before that, hooks are absent and no error occurs. Verified on Bun and Node.js package-manager flows for the chosen manager, with Yarn 1.22.22 behavior checked.
- **Combined with related features:** shared-document merges preserve other features' scripts, dependencies, README entries, and build config. Selecting `commitlint`, `lint-staged`, or `quality` replaces only its hook's placeholder and leaves others intact; the `husky` dependency and `prepare` script appear once. Quality lines reflect TypeScript/ESLint/framework-enabled scripts and add no scripts or dependencies. Conflicts in `scripts.prepare`, `devDependencies.husky`, hook names, duplicate hook contributions, hook contributions without Husky, `--husky-hooks` values/conflicts, missing linter for lint-staged, the `lint-staged` field, or the README "Git hooks" section throw the documented errors.
- **Dry-run output:** `create-js-pkg demo --dry-run --husky --yes --no-install` lists `.husky/pre-commit`, `.husky/commit-msg`, `.husky/pre-push`, and the existing files, with `git init` as the only command, writes nothing, and spawns nothing (no `husky`, no `.husky/_`). `--husky --dry-run --yes --no-install --no-git` fails with the conflict error and writes nothing. `--husky-hooks quality --dry-run --yes --no-install` adds no extra commands and shows the derived pre-push contributions in the plan.
- **Automated tests:** unit tests cover `husky.enabled` default false, `--husky`, `--no-husky`, `--husky-hooks` parsing/errors/implication/conflicts, conflicting flag combinations, `--husky` with `--no-git`, prompt gating on `git`, interactive `husky.hooks` multi-select defaults and linter gating, preselection from dependent tool flags, `--yes` variants, non-TTY behavior, rendering of the three placeholder hooks, quality-line derivation across base/TypeScript/ESLint/Vue combinations, replacement/composition of a hook contribution, the closed hook-name allowlist and invalid-name error, package.json `prepare`/devDependencies merge and conflicts, README section merge and conflict, and variant-winner errors. Integration tests generate projects with Husky alone, with `--husky-hooks quality` across feature combinations, and with a simulated dependent hook contributor (lint-staged/Commitlint), assert file trees/contents and deterministic JSON, and verify install-time `prepare` behavior with fakes and a real temporary Git repository where appropriate.

## Open questions

None remaining after the design session:

- Default hooks are placeholder scripts for `pre-commit`, `commit-msg`, and `pre-push` (chosen by the user instead of `husky init`'s `<package-manager> test` pre-commit hook); real contributors replace the placeholder for their hook.
- Husky requires Git initialization; `--husky` with `--no-git` is a conflict error.
- The `prepare` script is `"husky"` for all package managers; the production/omit-dev caveat is documented as an accepted trade-off.
- Yarn's documented `prepare` caveat is documented rather than worked around with `postinstall`/`pinst`.
- A follow-up `husky.hooks` multi-select (flag `--husky-hooks`) suggests Commitlint, lint-staged (only when a linter is enabled), and pre-push quality checks.
- Pre-push quality checks run the available existing scripts in order (`type-check` if TypeScript, `lint` if ESLint, `test` always) instead of adding a combined `check` script.
- Exact lint-staged and Commitlint hook commands and their configuration prompts remain owned by their separate dossiers; wrap-up reconciles their flags with `husky.hooks`.

## Wrap-up handoff

- **Shared wiring or registry edits deferred to wrap-up:**
  - Add the Husky feature descriptor, default hook placeholders/rendering, README contribution, and mirrored tests at the contract-defined paths; this session adds only this dossier.
  - Register `--husky` / `--no-husky` / `--husky-hooks <list>` in `src/args.ts` and `HELP_TEXT`, including conflicting-flag, invalid-value, linter-gate, and `--no-git` errors; update `README.md` options and examples.
  - Add the `husky.enabled` and `husky.hooks` prompts and config fields; reorder or derive the Git prompt so `git` is resolved before `husky.enabled`; show `husky.hooks` after the TypeScript/framework/ESLint prompts so its linter gate and quality derivation are resolved; map selected presets to enabling lint-staged/Commitlint and to the Husky quality flag; skip duplicate enable prompts in those features. Update `src/scaffold/prompts.ts`, `src/scaffold/config.ts`, authored specs, and the ordering notes in existing dossiers.
  - Add structured merge support for `package.json` (`scripts.prepare`, `devDependencies`, identical-value collapse), structured README sections, and the Git-hook contribution model (closed hook allowlist, placeholder replacement, deterministic ordering, conflict errors) plus `.husky/<hook>` rendering; render the Husky-owned `quality` pre-push lines from `husky.hooks` and the enabled `type-check`/`lint`/`test` scripts.
  - Ensure `git init` stays ordered before `<manager> install`; add next-step output for Husky when install is declined (run `<manager> install` / `<manager> run prepare` to activate hooks), and update dry-run output to list hook files without generating `.husky/_`.
  - Update `.agents/context/architecture.md`, `docs/architecture.md`, `docs/specs/`, and README once implemented; link this dossier from the tooling docs and mark status `implemented` only after its acceptance criteria pass.
- **Cross-tool reconciliation needed:**
  - lint-staged: require Husky, reuse the single `husky` dependency/`prepare` script, contribute its command to `.husky/pre-commit` (replacing the placeholder) when selected via `husky.hooks` or its own flag, own `lint-staged` configuration, gate its option on a linter feature (currently ESLint), and include `.jsx`/`.tsx`/`.vue` globs when React/Vue are enabled. Reconcile its enable flag/prompt with `husky.hooks` so the selection is asked once and duplicate enable questions are avoided. See the ESLint, React, and Vue dossiers' notes.
  - Commitlint: require Husky, reuse the single Husky installation, contribute its command to `.husky/commit-msg` (replacing the placeholder) when selected via `husky.hooks` or its own flag, using the `$1` commit-message file path with proper quoting; reconcile its enable flag/prompt with `husky.hooks` and do not add a second Husky install or `prepare` entry.
  - TypeScript / ESLint / React / Vue: no hook wiring inside those features; their dossiers defer hook decisions to Husky/lint-staged/Commitlint. Confirm none defines `scripts.prepare` or `.husky/*`; the `quality` preset consumes the existing scripts (`test`, `type-check`, and `lint`) rather than redefining them, so keep script names stable across feature combinations (including Vue's `type-check` override).
  - Prompt ordering: reconcile moving the Git prompt before `husky.enabled` and adding `husky.hooks` after Husky (and after TypeScript/framework/ESLint) with the orders recorded in the TypeScript, ESLint, React, and Vue dossiers (they currently place Git last). Future lint-staged/Commitlint prompts must appear before or derive `husky.enabled` and share the `husky.hooks` selection so enabling them implies Husky without a contradictory prompt.
  - Yarn/packaging: confirm the README and docs communicate the Yarn `prepare`/publishing caveat and the omit-dev `prepare` caveat; decide during wrap-up whether to add any user-facing documentation or leave them as edge cases.
- **Blockers:**
  - No accepted composable-feature contract exists yet: specs [0001](../specs/0001-scaffolding-mvp.md) and [0002](../specs/0002-guided-prompts.md) and ADRs [0001](../adr/0001-scaffolding-architecture.md)–[0003](../adr/0003-guided-prompts-and-git-identity.md) describe one fixed `vanilla-js` template. Implementation must wait for that contract and stays `designed` until then.
- **Suggested atomic commits:**
  1. `docs(tooling): design Husky tool setup`
  2. `feat(tools): add Husky feature descriptor and default hook placeholders` (with rendering and hook-contribution tests)
  3. `feat(cli): add Husky flags, enable prompt, and hook-script follow-up` (with args, prompt, linter-gate, Git-ordering, and non-TTY tests)
  4. `feat(scaffold): merge Husky package, README, and Git hook contributions` (with merge, quality-line derivation, and generated-output integration tests)
  5. `docs: document the Husky setup` (README, architecture map, spec updates, dossier status)
