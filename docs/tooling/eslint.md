# ESLint setup

- **Slug:** `eslint`
- **Status:** `designed`
- **Kind:** linter
- **Requires:** none (composes with the base package scaffold, optionally with [`typescript`](./typescript.md))
- **Conflicts with:** none (an explicit preset incompatible with a future framework feature is a configuration error)
- **Last verified:** 2026-12-16

## Purpose

Selecting this setup adds ESLint with [`eslint-config-any`](https://github.com/LacusSolutions/eslint-config-any) to the generated package:

- `eslint.config.mjs` selects exactly one `eslint-config-any` preset: Node.js, browser, Node.js and browser, React, Vue, or Next.js.
- `package.json` gains `eslint` and `eslint-config-any` as dev dependencies and `lint` / `lint:fix` scripts.
- `README.md` documents the lint scripts.
- Formatting comes from the Prettier integration bundled inside `eslint-config-any`; no separate Prettier configuration or dependency is generated.

When this setup is not selected, the generated project is byte-for-byte identical to the output without it.

Out of scope: standalone Prettier configuration, `vue2`, CommonJS, Jest, or Vitest presets (the generated package is ESM and uses `node:test`), editor integrations, CI workflow generation, Husky/lint-staged hook wiring, linting during scaffolding, and auto-fixing generated files.

No runtime modules are added in this session because the composable-feature contract does not exist yet. This dossier is the implementation handoff for that contract.

## References

Official documentation and package metadata checked on 2026-12-16:

- [`eslint-config-any` repository](https://github.com/LacusSolutions/eslint-config-any) and its README for versions `3.0.0-beta.3` (installed in this repository) and `2.5.0` (npm `latest`).
- [ESLint flat config documentation](https://eslint.org/docs/latest/use/configure/configuration-files) and [ESLint 10 notes](https://eslint.org/blog/) — flat config is the only format; `eslint.config.*` is resolved from the linted file upward; `.eslintignore` is gone; bare `eslint` lints the current directory using the config's file globs.
- [`eslint-config-any` 3.0.0-beta.3 API](https://github.com/LacusSolutions/eslint-config-any) — the beta 3 API is factory-based (`anyConfig.node()`), while stable 2.5.0 exposes arrays; the generated config follows beta 3.
- [ESLint `ignore` and default ignores](https://eslint.org/docs/latest/use/configure/configuration-files#globally-ignoring-files-with-ignores) — `eslint-config-any` already ignores `node_modules`, `dist`, `coverage`, and build output.
- [`eslint-config-any` 3.0.0-beta.3 `package.json`](https://registry.npmjs.org/eslint-config-any/3.0.0-beta.3) — peer dependencies and engines.

Versions verified against the npm registry on 2026-12-16 and in throwaway generated-like projects on Bun 1.4.5 and Node.js 26.15.0:

| Package             | Version checked | Notes                                                                                                                                                                                                                    |
| ------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `eslint`            | `10.17.0`       | Latest stable. `eslint-config-any@3.0.0-beta.3` declares peer `eslint ^10.3.0`.                                                                                                                                          |
| `eslint-config-any` | `3.0.0-beta.3`  | npm `next` tag. `latest` is `2.5.0`, which accepts only ESLint 9 (`>=9.22.0 <10.0.0`) and has no `next` preset. It is a pre-release, selected because this repository already uses it and the `next` preset is required. |
| `typescript`        | `~6.0.3`        | Contributed by [`typescript`](./typescript.md) only when TypeScript is enabled. Satisfies `eslint-config-any` peer `typescript >=5.8.0 <6.1.0`.                                                                          |

Constraints:

- `eslint-config-any@3.0.0-beta.3` requires `eslint ^10.3.0`, `node >=22`, and `bun >=1.4`. The generated package template currently declares `engines.node >=20.17.0` and `engines.bun >=1.1.0`; this feature does not change those engines. Package managers may emit an engine warning, and a strict engine configuration may refuse the install. See [Wrap-up handoff](#wrap-up-handoff).
- `eslint-config-any` bundles `prettier` (`~3.9.9`), `prettier-plugin-jsdoc`, `eslint-plugin-prettier`, `typescript-eslint` (`~8.70.1`), Vue, React, Next.js, import, and other plugins as direct dependencies. No extra plugin packages are required.
- `eslint-config-any`'s TypeScript layer uses `parserOptions.projectService: true`. It applies only to TypeScript files, so JavaScript-only projects need no `tsconfig.json`; TypeScript projects reuse the `tsconfig.json` contributed by the TypeScript setup.
- The beta 3 API exposes config factories: `anyConfig.node(options?)`, `anyConfig.browser(...)`, `anyConfig.sharedNodeAndBrowser(...)`, `anyConfig.react(...)`, `anyConfig.vue(...)`, and `anyConfig.next(...)`. Each returns an ESLint flat-config array accepted as the default export. Stable 2.5.0 exports arrays instead (`[...anyConfig.node]`) and is not compatible with this config file.

## Prompts

| Id               | Type    | Message                                                                                          | Options / default                                                                                                                                         | Shown when                                                                                                                           | `--yes` value | Flag                       |
| ---------------- | ------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------- | -------------------------- |
| `eslint.enabled` | confirm | `Use ESLint?` (the word `ESLint` is emphasized with the existing bold-cyan field style)          | default `false`                                                                                                                                           | interactive, without `--yes`, when neither `--eslint` nor `--no-eslint` is given and no `--eslint-config` is given                   | `false`       | `--eslint` / `--no-eslint` |
| `eslint.preset`  | select  | `Which ESLint config?` (the word `ESLint` is emphasized; the prompt lists human-readable labels) | `Node.js` → `node` (default), `Browser` → `browser`, `Node.js and browser` → `sharedNodeAndBrowser`, `React` → `react`, `Vue` → `vue`, `Next.js` → `next` | `eslint.enabled` is true, interactive, without `--yes`, when `--eslint-config` is absent and no framework feature derives the preset | `node`        | `--eslint-config <preset>` |

- **Prompt order:** after `typescript.enabled` and any framework prompt (currently [`react`](./react.md)'s `react.enabled` and `react.minVersion`, which must run before `eslint.enabled`/`eslint.preset` so the preset can be derived) and before the description prompt, so tooling questions stay grouped: `package name` → `typescript.enabled` → `react.enabled` → `react.minVersion` → `eslint.enabled` → `eslint.preset` → `description` → `keywords` → `author` → `package manager` → `install` → `git`. Wrap-up reconciles this with future framework prompts: Vue/Next.js selections must also be collected before `eslint.preset` if they are to derive it.
- **Default false:** preserves the current default scaffold and `--yes` output. ESLint is opt-in through the prompt, `--eslint`, or `--eslint-config`.
- **Derived presets:** the [`react`](./react.md) feature supplies preset `react` without asking, and a future framework feature (`vue`, `next`) supplies its matching preset (`vue`, `next`). When the preset is derived, `eslint.preset` is not shown; an explicit `--eslint-config` with a different preset is an error (`Conflicting ESLint preset "<preset>" with feature "<feature>"`). A future Next.js feature is React-based and its `next` preset takes precedence over React's `react` preset. With `--yes` and no derived value, the preset is `node`.
- **`--eslint-config` implies enablement:** passing `--eslint-config <preset>` sets `eslint.enabled = true` without requiring `--eslint`. Combining it with `--no-eslint` is an error (`Conflicting options: --no-eslint and --eslint-config`).
- **Flag rules:** no short aliases. Passing both `--eslint` and `--no-eslint` is an error (`Conflicting options: --eslint and --no-eslint`), not last-one-wins. `--eslint-config` takes a value; unknown values fail with `Unsupported ESLint config "<value>". Expected one of: node, browser, sharedNodeAndBrowser, react, vue, next`. Accepted values are the exact `eslint-config-any` factory names so no alias table is needed.
- **No other questions:** `eslint-config-any` owns rules and formatting. Prettier, plugin choices, and add-ons are not asked.

## Package changes

### Dependencies

| Package             | Range           | Field             | Reason                                                                                                                                                                                                | Condition                              |
| ------------------- | --------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `eslint`            | `^10.17.0`      | `devDependencies` | Required peer of `eslint-config-any@3.0.0-beta.3` (`^10.3.0`) and the `lint` / `lint:fix` CLI.                                                                                                        | `eslint.enabled`                       |
| `eslint-config-any` | `^3.0.0-beta.3` | `devDependencies` | Shared strict lint and Prettier configuration with environment and framework presets. Range matches this repository; caret accepts `3.0.0` stable when published and stays below `4.0.0`.             | `eslint.enabled`                       |
| `typescript`        | `~6.0.3`        | `devDependencies` | `eslint-config-any` imports `typescript-eslint` and declares `typescript >=5.8.0 <6.1.0`. Declared explicitly only when TypeScript is also enabled; the range is identical to the TypeScript dossier. | `eslint.enabled && typescript.enabled` |

Not declared:

- `prettier` and `prettier-plugin-jsdoc` are direct dependencies of `eslint-config-any` and are wired by its built-in Prettier layer. Generated projects need no separate Prettier config or dependency.
- `typescript` is not declared in JavaScript-only ESLint projects (user decision). Package managers auto-install the `typescript` peer of `typescript-eslint` (verified with Bun, which installed `6.0.3`), and the TypeScript config layer only matches TypeScript files. See [Edge cases](#edge-cases).

### package.json fields and scripts

| Field or script    | Value            | Merge rule                                                                                                                                                                                                                                           | Condition        |
| ------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `scripts.lint`     | `"eslint"`       | Add key; bare ESLint lints the project root with the config's file globs. Error if another feature defines `lint` with a different command.                                                                                                          | `eslint.enabled` |
| `scripts.lint:fix` | `"eslint --fix"` | Add key; portable across package managers (no nested script call). Error if another feature defines `lint:fix` with a different command.                                                                                                             | `eslint.enabled` |
| `devDependencies`  | Packages above   | Merge keyed by package. Error if another feature declares the same package with a different range, for example `Conflicting dependency "typescript"` when ESLint and TypeScript disagree. Identical ranges from both features collapse to one entry. | `eslint.enabled` |
| `engines`          | Unchanged        | This setup does not raise the generated package's runtime floor.                                                                                                                                                                                     | always           |
| Other fields       | Unchanged        | `type`, `exports`, `files`, `main`, `module`, `types`, `scripts.build`, `scripts.test` are untouched.                                                                                                                                                | always           |

The generated JSON must keep deterministic formatting and key order so snapshots and dry-run comparisons are stable.

## Files and templates

| Target              | Source or content                                      | Variant condition         | Rendered | Notes                                                                                   |
| ------------------- | ------------------------------------------------------ | ------------------------- | -------- | --------------------------------------------------------------------------------------- |
| `eslint.config.mjs` | ESLint config template (content below), one per preset | `eslint.enabled === true` | Yes      | Exactly one preset is selected by `eslint.preset`; see "Exactly one winner".            |
| `README.md`         | Contribution to the generated README scripts list      | `eslint.enabled === true` | Yes      | Adds `lint` and `lint:fix` entries through the README contribution; never text-patched. |

### `eslint.config.mjs`

ESLint config template content (one rendered file; the selected preset maps to one factory call):

```javascript
import anyConfig from 'eslint-config-any';

export default anyConfig.{{eslintConfigFactory}}({
  ignores: [...anyConfig.files.ignores, 'package-lock.json'],
});
```

The explicit `ignores` preserves the package's defaults while ignoring the npm lockfile that ESLint otherwise parses when a project installs dependencies with npm. When Bun test is selected, the factory options also add an `import-x/no-unresolved` rule with `ignore: ['^bun:']` so `bun:test` imports lint cleanly. When React 16.8 JavaScript classic JSX is selected, the options add `no-unused-vars` with `varsIgnorePattern: '^React$'` so the classic JSX `React` import is recognized.

| Selected preset (`eslint.preset`) | Rendered `{{eslintConfigFactory}}` | Prompt label        |
| --------------------------------- | ---------------------------------- | ------------------- |
| `node`                            | `node`                             | Node.js             |
| `browser`                         | `browser`                          | Browser             |
| `sharedNodeAndBrowser`            | `sharedNodeAndBrowser`             | Node.js and browser |
| `react`                           | `react`                            | React               |
| `vue`                             | `vue`                              | Vue                 |
| `next`                            | `next`                             | Next.js             |

- The placeholder value comes from a closed typed map of the six presets to identifiers, validated after lookup; user input is never interpolated into the config file.
- The blank line after the import is required to avoid the `import-x/newline-after-import` warning when the generated project lints its own `eslint.config.mjs` under bare `eslint`.
- No per-framework overrides are generated: React/Vue/Next rules and globals come from the chosen factory. Future framework features may contribute extra config objects through the shared build/config contract rather than rewriting this file.

### Exactly one winner

- `eslint.config.mjs` is a single logical target with one variant per preset plus the disabled state. The resolver selects the template for `eslint.preset` when `eslint.enabled` is true and writes nothing when false. Zero or multiple matching variants is a configuration error; the generated tree never contains more than one `eslint.config.mjs`.
- The template file is named per the composable-feature contract; the target path is always `eslint.config.mjs`.

## Shared-document contributions

- **package.json:** Keyed contributions to `devDependencies` and `scripts` as listed above. Conflicts fail with an error naming the field or package and both values, for example `Conflicting package.json field "scripts.lint"` or `Conflicting dependency "typescript"`. `scripts.lint` and `scripts.lint:fix` are new keys; no other feature may replace them with a different command.
- **.gitignore:** No contribution. `eslint-config-any` ignores `node_modules`, `dist`, and `coverage`; the generated scripts do not enable ESLint caching, so no `.eslintcache` entry is needed.
- **Git hooks:** No contribution. Hook wiring belongs to the Husky + lint-staged dossier, which may call `eslint --fix` on staged files.
- **lint-staged:** No contribution from this feature. A future lint-staged dossier consumes `scripts.lint:fix` or invokes `eslint --fix` on staged files; error if it defines a conflicting lint-staged command for the same globs.
- **Build config:** No contribution. `eslint.config.mjs` is independent of Rollup.
- **Test setup:** No contribution. The generated tests run with `node:test` under Node.js and Bun; `node` preset provides Node.js globals, and no Jest/Vitest globals are needed.
- **README:** Contribute structured script entries to the generated scripts list: `lint` (`# lint with ESLint`) and `lint:fix` (`# lint and auto-fix`), using the resolved package manager invocation style of the base README (`<manager> run lint`, `<manager> run lint:fix`). Duplicate script keys are a conflict error naming the key. The README template must expose the scripts list as a structured contribution.

## Relations and ordering

- **Requires:** the core package scaffold and its shared-document merge support for `package.json` scripts/devDependencies and README scripts. It does not require TypeScript, a framework, or any build change.
- **Implications:** enabling together with [`react`](./react.md) or a future `vue`/`next` feature derives `eslint.preset` unless explicitly overridden; the override must match or generation fails.
- **Conflicts:** `--eslint` with `--no-eslint`; `--no-eslint` with `--eslint-config`; an explicit `--eslint-config` preset incompatible with a selected framework feature; unknown or missing `--eslint-config` value.
- **TypeScript interaction:** reads `typescript.enabled`. ESLint always declares `typescript` `~6.0.3` because `eslint-config-any`'s React plugin has a required `typescript` peer; when TypeScript is also enabled the range collapses to one entry. The `react` preset can still lint `.ts`/`.tsx` files where applicable; with TypeScript enabled the TypeScript layer activates and uses `tsconfig.json` via `projectService`. No parser or plugin dependency is added directly; `typescript-eslint` is bundled in `eslint-config-any`.
- **Framework interactions:** [`react`](./react.md) supplies `.jsx`/`.tsx` source extensions and build config and derives the `react` preset; future Vue (`.vue`) and Next.js features will do the same; this dossier only selects the matching 3.0 preset. `next` includes the React stack, so `react` must not also be added alongside `next`. `eslint-config-any@3.0.0-beta.3` declares `next ^16.0.0` as an optional peer; a Next.js project's own `next` dependency satisfies it.
- **Husky + lint-staged / Commitlint:** no direct interaction. A future hook dossier may add a lint-staged entry calling `eslint --fix`; Commitlint is unaffected.
- **Prompt order:** `typescript.enabled` → `react.enabled` → `react.minVersion` → `eslint.enabled` → `eslint.preset` → `description` (see [Prompts](#prompts)). Future Vue/Next.js prompts must precede `eslint.preset` to derive it.
- **Derived values:** `eslintConfigFactory` follows `eslint.preset`; extra factory options follow `testRunner === 'bun-test'` and classic React 16.8 JavaScript; `package.json` scripts and README script entries follow `eslint.enabled`; the `typescript` dev dependency follows `eslint.enabled`.

## Commands and post-install

- No scaffold-time command is added. The command sequence stays `git init` (when enabled) followed by `<manager> install` (when enabled). ESLint does not run during generation and does not fix generated files.
- No `prepare` script or hook is added.
- Generated scripts:
  - `lint`: `eslint` — bare ESLint lints the project root using the config's file globs, including `src/`, `tests/`, `eslint.config.mjs`, `rollup.config.js`, JSON, and Markdown files matched by `eslint-config-any`.
  - `lint:fix`: `eslint --fix`.
- Next-step output should include `<manager> run lint` alongside build and test when ESLint is enabled. This is a CLI output change deferred to wrap-up.
- If install is declined, files are still written and `lint` / `lint:fix` fail with the package manager's missing-binary error until dependencies are installed; the generated README documents the install command.
- If Git is declined or unavailable, nothing changes: there are no hooks, prepare steps, or ignore entries from this feature.
- Dry-run lists `eslint.config.mjs` and the same commands; it must not spawn `eslint` or Prettier.

## Edge cases

- **`--yes`, explicit flags, and non-TTY:** `--yes` alone leaves ESLint disabled and preserves current output. `--eslint --yes` enables ESLint with preset `node`. `--eslint --eslint-config browser --yes` uses `browser`. `--eslint-config react` implies enablement. `--eslint-config` without a value is the standard missing-value error. `--no-eslint` forces disabled and conflicts with `--eslint` or `--eslint-config`. A non-TTY run without `--yes` still fails with the existing actionable message; a non-TTY run with `--yes` and `--eslint` / `--eslint-config` works with no prompts.
- **Dependencies not installed:** generated config and scripts are valid; running `lint` fails until install runs. `eslint` and `eslint-config-any` are declared explicitly.
- **Git declined or unavailable:** no effect; no hooks, no prepare script, no ignore changes.
- **Module system and package manager differences:** generated package is ESM (`"type": "module"`), and `eslint.config.mjs` is explicitly ESM on both Node.js and Bun. No CommonJS preset is ever selected. npm, pnpm, yarn, and Bun all resolve local binaries through their script runner. ESLint 10 resolves config files from each linted file upward; the config sits at the project root, matching the flat single-package layout.
- **JavaScript-only project:** `eslint-config-any` imports `typescript-eslint` and `@eslint-react/core` at config load time, both of which require `typescript`; the ESLint feature therefore declares `typescript ~6.0.3` even when the TypeScript feature is off, so npm, Bun, pnpm, and Yarn classic layouts resolve cleanly. Linting JavaScript works with no `tsconfig.json`, and the TypeScript layer matches only `.ts`/`.tsx` files.
- **Generated files lint cleanly enough to exit 0:** `eslint-config-any` sets `prettier/prettier` to `warn`, so formatting differences and some style diagnostics are warnings, not failures; `lint` exits 0 when there are no errors and `lint:fix` fixes the auto-fixable warnings. `eslint.config.mjs` includes the required blank line after its import. The base test file's explicit relative import (`../src/index.js`) emits a non-fatal `import-x/extensions` warning under `eslint-config-any`; it does not fail `lint` and the base template is not changed by this feature. Generated `README.md` and `package.json` matched by bare `eslint` produce no errors.
- **Config-any version drift:** the config file uses the beta 3 factory API; upgrading to or downgrading across the 2.x array API is a break. The `^3.0.0-beta.3` range stays on 3.x (including `3.0.0` stable once published) and must be rechecked when 3.0.0 final ships.
- **Engine divergence:** `eslint-config-any@3.0.0-beta.3` declares `node >=22` and `bun >=1.4`, above the generated package's declared `engines` (`>=20.17.0` / `>=1.1.0`). Installation on the floor versions may emit engine warnings or fail under strict engine enforcement. This feature leaves generated `engines` unchanged; wrap-up decides whether to raise the base engine floor (which also affects `@types/node` and `tsx` in the TypeScript dossier).
- **Conflicting or missing features:** a future framework feature must either derive its matching preset or conflict with an incompatible explicit preset at generation time. Future test-runner or CommonJS features need a new dossier decision to add `jest`/`vitest`/`commonjs` presets; they are not offered here.

## Acceptance criteria

- **Minimal generated project:** `create-js-pkg demo --eslint --yes --no-install --no-git` creates `eslint.config.mjs` with `export default anyConfig.node({ ignores: [...anyConfig.files.ignores, 'package-lock.json'] });`, `package.json` with `scripts.lint = "eslint"`, `scripts.lint:fix = "eslint --fix"`, and exact dev dependency ranges `eslint ^10.17.0`, `eslint-config-any ^3.0.0-beta.3`, and `typescript ~6.0.3` (no `prettier`), and a `README.md` documenting `lint` and `lint:fix`. There is no `src/index.js` change and no other new file.
- **Default stays unchanged:** `create-js-pkg demo --yes --no-install --no-git` and `create-js-pkg demo --no-eslint --yes --no-install --no-git` produce exactly the current vanilla JavaScript tree, scripts, and `package.json`.
- **Each preset renders one config:** all six presets produce `eslint.config.mjs` with the matching `anyConfig.<factory>({ ... })` call and no other variant (plus the Bun-test and classic React JS rule options when applicable); invalid `--eslint-config` values fail with the documented message.
- **Generated project works:** after install, `npm run lint`, `bun run lint`, `pnpm run lint`, and `yarn run lint` exit 0 across JavaScript-only, TypeScript, React classic/automatic, and Bun-test projects. With TypeScript enabled, `package.json` has a single `typescript ~6.0.3` entry and linting `.ts` files uses the TypeScript layer without a separate tsconfig. Installing and linting was verified in generated-project execution tests.
- **Combined with related features:** shared-document merges preserve other features' scripts, dependencies, README entries, and build config. Conflicts in `scripts.lint`, `scripts.lint:fix`, `devDependencies.eslint`, `devDependencies.eslint-config-any`, or `devDependencies.typescript` (different range) throw the documented error. Duplicate `typescript ~6.0.3` from ESLint and TypeScript collapses to one entry. A future React/Vue/Next feature derives its preset; an incompatible explicit preset fails with the documented error.
- **Dry-run output:** `--dry-run --eslint` lists `eslint.config.mjs` and the existing files, with the normal commands (`git init`, `<manager> install`), writes nothing, and spawns nothing. `--eslint --yes --no-install --no-git` produces a plan with no commands.
- **Automated tests:** unit tests cover `eslint.enabled` default, `--eslint`, `--no-eslint`, conflicting flags, `--eslint-config` enablement, missing/unknown preset values, `--yes` default and enabled variants, preset derivation/conflict hooks, non-TTY behavior, rendering of all six `eslint.config.mjs` variants, package.json scripts/devDependencies, README script contribution, conditional `typescript` dependency and merge with the TypeScript feature, and variant-winner errors. Shared-merge tests cover success and every conflict message. Integration tests generate JavaScript-only and TypeScript projects with and without ESLint, assert file trees and contents, and run `lint` (and `lint:fix`) after install.

## Open questions

None. The version line (beta 3 + ESLint 10), the six-preset single-select prompt, the conditional `typescript` dependency, and the bare `lint` / `lint:fix` scripts are resolved above. The engine-floor divergence and the JS-only `typescript` peer behavior are recorded as edge cases and wrap-up reconciliation items.

## Wrap-up handoff

- **Shared wiring or registry edits deferred to wrap-up:**
  - Add the ESLint feature descriptor, config template, and mirrored tests at the contract-defined paths; this session adds only this dossier.
  - Register `--eslint` / `--no-eslint` / `--eslint-config <preset>` in `src/args.ts` and `HELP_TEXT`, including conflicting-flags and invalid-preset errors; update `README.md` options and examples.
  - Insert `eslint.enabled` and `eslint.preset` prompts after `typescript.enabled`; update `src/scaffold/prompts.ts`, `src/scaffold/config.ts`, and authored specs. Reconcile ordering with future framework prompts so framework answers can derive `eslint.preset`.
  - Add structured merge support for `package.json` scripts and `devDependencies` (including identical-range collapse) and README scripts, plus single-target preset rendering for `eslint.config.mjs`.
  - Include `lint` in next-step output when ESLint is enabled; expose `eslint.enabled` and `eslint.preset` to framework features.
  - Update `.agents/context/architecture.md`, `docs/architecture.md`, `docs/specs/`, and README once implemented; link this dossier from the tooling docs.
- **Cross-tool reconciliation needed:**
  - TypeScript: reuse `typescript ~6.0.3` and resolve the dependency merge when both features are enabled; confirm `projectService` sees the TypeScript setup's `tsconfig.json`. The TypeScript dossier's own `typescript-eslint` note still matches.
  - React / Vue / Next.js: derive `eslint.preset` from the selected framework or fail on an incompatible explicit preset; the framework features supply source extensions and build config, while `eslint-config-any` supplies lint plugins. Ensure a Next.js project's `next ^16` dependency satisfies the optional peer.
  - Husky + lint-staged: decide whether staged files run `eslint --fix`; do not add hook wiring inside the ESLint feature.
  - Prettier: formatting is owned by `eslint-config-any`; if a separate Prettier dossier is added, reconcile ownership rather than generating two configs.
  - Base template engines: decide whether to raise `engines.node` / `engines.bun` to satisfy `eslint-config-any@3.0.0-beta.3` (`node >=22`, `bun >=1.4`); this also affects `@types/node` and `tsx` from the TypeScript dossier.
  - eslint-config-any release channel: recheck the `^3.0.0-beta.3` range when `3.0.0` final is published and consider pinning a stable range then.
- **Blockers:**
  - No accepted composable-feature contract exists yet: specs [0001](../specs/0001-scaffolding-mvp.md) and [0002](../specs/0002-guided-prompts.md) and ADRs [0001](../adr/0001-scaffolding-architecture.md)–[0003](../adr/0003-guided-prompts-and-git-identity.md) describe one fixed `vanilla-js` template. Implementation must wait for that contract and stays `designed` until then.
- **Suggested atomic commits:**
  1. `docs(tooling): design ESLint tool setup`
  2. `feat(tools): add ESLint feature descriptor and config template` (with preset-rendering tests)
  3. `feat(cli): add ESLint flags and prompts` (with args, prompt, and non-TTY tests)
  4. `feat(scaffold): merge ESLint package, dependency, and README contributions` (with merge and generated-output integration tests)
  5. `docs: document the ESLint setup` (README, architecture map, spec updates, dossier status)
