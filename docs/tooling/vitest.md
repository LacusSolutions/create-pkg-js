# Vitest setup

- **Slug:** `vitest`
- **Status:** `designed`
- **Kind:** `test`
- **Requires:** none (composes with the base package scaffold and optionally [`typescript`](./typescript.md), [`eslint`](./eslint.md), [`react`](./react.md), [`vue`](./vue.md), and [`husky`](./husky.md))
- **Conflicts with:** [`jest`](./jest.md) and any other test-runner feature: the unit-testing category is single-choice, and Vitest replaces the base `node:test` / `bun test` setup rather than layering on it
- **Last verified:** 2026-12-17

## Purpose

Selecting this setup replaces the generated package's `node:test` / `bun test` runner with [Vitest](https://vitest.dev/) 5:

- `vitest.config.js` is generated at the package root for every Vitest project. Plain JavaScript, TypeScript, and React projects use the `node` test environment; React projects also set Vite's Oxc JSX runtime to `'automatic'` (minimum React `17`/`18`/`19`) or `'classic'` (minimum React `16.8`). Vue projects generate a config that imports and merges the Vue-owned `vite.config.js` with `mergeConfig` and sets the `happy-dom` environment, reusing the existing `@vitejs/plugin-vue` transform.
- Generated tests import `describe`, `expect`, and `test` from `vitest` instead of `node:test` and `node:assert/strict`. Tests and source keep the sample content for every language/framework combination: vanilla, React automatic/classic JSX (rendered with `react-dom/server` in the `node` environment), and Vue composable plus `SayHi.vue` SFC tests mounted with `@vue/test-utils` under `happy-dom`.
- `package.json` gains `vitest`, `vite`, and `@vitest/coverage-v8` as dev dependencies; Vue projects additionally gain `@vue/test-utils` and `happy-dom`. It replaces `scripts.test` with the non-watch `vitest run` command and adds `scripts.test:watch` (`vitest`) and `scripts.test:coverage` (`vitest run --coverage`).
- The runtime-dependent base/TypeScript/React/Vue `test` commands and the conditional `tsx` dependency are suppressed because Vitest owns the test runner; Vite's transform pipeline handles TypeScript, JSX, TSX, and `.vue` files instead.
- `.gitignore` gains `.vitest/` for Vitest artifacts as recommended by the official guide.
- Test placement is asked by the shared `unit-testing.location` follow-up prompt for every test runner: `tests/` at the project root (default), beside source files (`src/foo.ts` → `src/foo.test.ts`; `.spec.*` is also accepted), or `src/__tests__/`. Generated samples use `.test.*` in every placement; Vitest's default include pattern discovers both `.test.*` and `.spec.*` in all three placements. For Vue colocated projects, the single test splits into `src/greeting.test.*` (composable) and `src/SayHi.test.*` (SFC mount).
- `README.md` documents the Vitest test scripts, the Node.js requirement to run them (including in Bun-generated projects), and that Bun users must use `bun run test` rather than `bun test`.

When this setup is not selected, the generated project stays byte-for-byte identical to the output without it.

Out of scope: Jest and other runners (mutually exclusive), CommonJS mode, Vitest browser mode (`@vitest/browser` with Playwright/WebdriverIO), `@vitest/ui`, coverage thresholds or gates, `vitest typecheck` / type-level benchmarks, `istanbul` coverage, a separate setup file, React Testing Library or jsdom, Vue SFC interaction tests beyond mounting and asserting rendered text, snapshot testing policies, CSS/styling handling, CI workflow generation, editor integrations, running Vitest during scaffolding, and auto-fixing generated files. ESLint presets for Vitest are not added because generated tests import from `vitest` explicitly and need no ambient globals.

No runtime modules are added in this session because the composable-feature contract does not exist yet. This dossier is the implementation handoff for that contract.

## References

Official documentation and package metadata checked on 2026-12-17:

- [Vitest — Getting Started](https://vitest.dev/guide/) — install `vitest`, add the `test` script, use `vitest run` for a single run, warning to use `bun run test` instead of `bun test` in Bun projects, and the recommendation to add `.vitest/` to `.gitignore`. States Vitest requires Vite `>=6.4.0` and Node `>=22.12.0`.
- [Vitest — Configuring Vitest](https://vitest.dev/config/) — config file lookup order (`vitest.config.*` before `vite.config.*`), `defineConfig` from `vitest/config`, and extending an existing Vite config with `mergeConfig` when using a separate `vitest.config.js`.
- [Vitest — Command Line Interface](https://vitest.dev/guide/cli) — `vitest` watch-mode default (runs once in CI/non-TTY), `vitest run` single run, and the warning to pass `--run` in tools such as lint-staged because watch mode does not exit.
- [Vitest — Coverage](https://vitest.dev/guide/coverage) — `v8` is the default/recommended provider, requires `@vitest/coverage-v8`, and is documented as not working on runtimes without V8 coverage such as Bun; the official example script uses `vitest run --coverage`.
- [Vitest — Test Environment](https://vitest.dev/guide/environment) — `node` is the default environment; `jsdom` and `happy-dom` are optional peer packages; environments apply while tests run in Node.js.
- [Vitest — Writing Tests](https://vitest.dev/guide/learn/writing-tests) — default test file patterns include `**/*.test.{js,jsx,ts,tsx}`, explicit imports from `vitest`, and TypeScript support out of the box through Vite (no type-check during test run).
- [Vite — JSX](https://vite.dev/guide/features#jsx) and [Vite — `oxc` option](https://vite.dev/config/shared-options#oxc) — Vite 8 transforms `.jsx`/`.tsx` through Oxc; `oxc.jsx.runtime` selects `'automatic'` or `'classic'`; TypeScript `jsx` config is respected.
- [Vue — Testing guide](https://vuejs.org/guide/scaling-up/testing.html) — Vitest is the recommended runner for Vite-based Vue projects; `@vue/test-utils` is the official component mounting library; component tests use a DOM environment.
- [create-vue Vitest template](https://github.com/vuejs/create-vue/blob/main/template/config/vitest/vitest.config.js.ejs) — reference `vitest.config.js` using `mergeConfig(viteConfig, defineConfig(...))`, `@vue/test-utils`, and a DOM environment.
- [Vue Test Utils](https://github.com/vuejs/test-utils) and [`happy-dom`](https://github.com/capricorn86/happy-dom).

Versions verified against the npm registry on 2026-12-17 and in throwaway generated-like projects on Node.js 26.15.0 and Bun 1.4.5:

| Package                                | Version checked       | Notes                                                                                                                                                                                                                                                                                        |
| -------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vitest`                               | `5.1.2`               | Latest stable (`beta` `5.2.0-beta.3`). Engines `node ^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0`; required peer `vite ^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0`; optional peers include `@vitest/coverage-v8 5.1.2`, `happy-dom`, `jsdom`, and `@types/node ^22.0.0 \|\| >=24.0.0`. Shipped as `bin: vitest`. |
| `@vitest/coverage-v8`                  | `5.1.2`               | V8 coverage provider for `test:coverage`; exact peer `vitest 5.1.2` and optional peer `@vitest/browser 5.1.2`. Declared explicitly so coverage never prompts to install a package after generation.                                                                                          |
| `vite`                                 | `8.4.4`               | Latest stable; required peer of Vitest 5. Engines `node ^20.19.0 \|\| >=22.12.0`. Declared explicitly for every Vitest project and shared with [`vue`](./vue.md)'s `vite ^8.4.4` entry rather than duplicated.                                                                               |
| `@vue/test-utils`                      | `2.6.0`               | Official Vue component mounting library; peers `vue 3.x`, `@vue/compiler-dom 3.x`, and optional `@vue/server-renderer 3.x` (all supplied by `vue`'s dependencies). Only for Vue projects.                                                                                                    |
| `happy-dom`                            | `21.0.4`              | DOM environment package for Vitest in Vue projects; optional peer `happy-dom: "*"` of Vitest. Engines `node >=20.0.0`, so it does not further raise the Node floor beyond Vitest 5. Chosen over `jsdom` 31, which requires Node `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0`.                      |
| `vue` (reused)                         | `3.5.47`              | Contributed by the [`vue`](./vue.md) dossier as peer/dev `^3.4.0`. Satisfies `@vue/test-utils` peers and provides `vue/server-renderer`.                                                                                                                                                     |
| `vite` / `@vitejs/plugin-vue` (reused) | `8.4.4` / `6.1.1`     | Contributed by [`vue`](./vue.md); Vitest merges `vite.config.js` and reuses `@vitejs/plugin-vue` to compile `.vue` files for tests. The `vite` range is identical and collapses to one dependency.                                                                                           |
| `typescript` (reused)                  | `~6.0.3`              | Contributed by [`typescript`](./typescript.md) only for type-checking; Vitest 5 transforms TypeScript itself through Vite/Oxc and needs no transformer dependency. `tsc --noEmit` checks generated tests importing `vitest`.                                                                 |
| `vue-tsc` (reused)                     | `^3.4.2`              | Contributed by [`vue`](./vue.md) when TypeScript and Vue are enabled; verified to type-check Vue tests importing `vitest`, `@vue/test-utils`, and `SayHi.vue` with the existing `tsconfig.json`.                                                                                             |
| `tsx` (suppressed)                     | —                     | Contributed by TypeScript/React/Vue for the base node test commands; suppressed when Vitest is enabled because no base test command remains. Vite transforms TypeScript and JSX instead.                                                                                                     |
| `@types/node` (conflict)               | `^20.19.43` currently | The [`typescript`](./typescript.md) dossier declares the Node 20 line. Vitest 5's optional peer expects `^22.0.0 \|\| >=24.0.0`; this setup does not redeclare it, and wrap-up must raise it to a Node 22 line (for example `^22.20.8`) when raising the generated engine floor.             |

Version policy and constraints:

- **Vitest 5 selected:** user decision. Vitest 5.1.2 is the current stable line and matches the repository's own Node.js `>=22.13.0` requirement and the Vue dossier's Vite 8 dependency. It raises the effective Node.js floor of the generated test scripts to `^22.12.0 || ^24.0.0 || >=26.0.0`. The generated template currently declares `engines.node >=20.17.0`; this feature leaves `engines` unchanged like the ESLint and Vue dossiers, and wrap-up must raise the generated engine floor and the TypeScript dossier's `@types/node` major. Node 23 and 25 are outside Vitest 5's declared range.
- **Vite is declared explicitly:** Vitest 5 lists `vite` as a required, non-optional peer. Declaring `vite ^8.4.4` for every Vitest project makes resolution deterministic across package managers and collapses with Vue's identical declaration. For non-Vue projects Vite exists only for Vitest; the Rollup build (or Vue's Vite library build) is unchanged.
- **V8 coverage provider:** Vitest's docs recommend `v8` and make it the default provider; `@vitest/coverage-v8` must match `vitest`'s exact peer version (`5.1.2`). `test:coverage` runs under Node.js via the local Vitest bin even in Bun-generated projects, where the `bun run test:coverage` script was verified to produce coverage. Invoking coverage directly under Bun (`bun node_modules/vitest/vitest.mjs run --coverage`) is not supported because the docs state `v8` coverage does not work on Bun.
- **Vue DOM tests:** `@vue/test-utils` with `happy-dom` is the selected Vue component-test approach. `jsdom` is not used; `happy-dom` keeps the Node floor at `>=20` and the peer is optional in Vitest, while `@vue/test-utils` peers are supplied by `vue`. `vitest.config.js` uses `mergeConfig` so `@vitejs/plugin-vue` stays configured only in `vite.config.js`.
- **No React plugin:** `@vitejs/plugin-react` is not needed for the generated React samples. Vite 8 Oxc transforms `.jsx`/`.tsx` out of the box; the config sets `oxc.jsx.runtime` explicitly to `'automatic'` for React minimum `17`/`18`/`19` and `'classic'` for minimum `16.8`, matching the [`react`](./react.md) dossier. Verified for automatic JS/TSX (including `.jsx` without an `@jsxRuntime` pragma) and for classic React `16.14.0` JS/TSX.
- **Explicit test API imports:** generated tests import from `vitest`, so `globals` stays disabled, `tsconfig.json` needs no `vitest/globals` type entry, and ESLint needs no Vitest globals environment.
- **Always generate `vitest.config.js`:** user decision. Every Vitest project gets a config file; Vue projects merge the Vue-owned `vite.config.js` instead of duplicating plugins, and `vite.config.js` is never modified by Vitest.

## Prompts

| Id                      | Type    | Message                                                                            | Options / default                                                                                                                                                               | Shown when                                                                                                          | `--yes` value | Flag                                                |
| ----------------------- | ------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------- |
| `vitest.enabled`        | confirm | `Use Vitest for tests?` (the word `Vitest` is emphasized with the bold-cyan style) | default `false`                                                                                                                                                                 | interactive, without `--yes`, when neither `--vitest` nor `--no-vitest` is given and no other test runner is chosen | `false`       | `--vitest` / `--no-vitest`                          |
| `unit-testing.location` | select  | `Where should tests be placed?`                                                    | `tests/` directory → `tests` (default); Beside source files → `colocated` (`src/foo.ts` → `src/foo.test.ts`; `.spec.*` also accepted); `src/__tests__/` directory → `src-tests` | interactive, without `--yes`, after the unit-testing runner selection for every runner member                       | `tests`       | `--test-location <tests \| colocated \| src-tests>` |

- **Prompt order:** the same test-runner slot as [`jest`](./jest.md), after framework and linter prompts and before Git/Husky, followed immediately by the shared placement prompt: `package name` → `typescript.enabled` → `react.enabled` → `react.minVersion` → `vue.enabled` → `eslint.enabled` → `eslint.preset` → test-runner slot (`vitest.enabled` / `jest.enabled`, single-choice) → `unit-testing.location` → `git` → `husky.enabled` → `husky.hooks` → `description` → `keywords` → `author` → `package manager` → `install`. Wrap-up reconciles the single-choice test-runner category, prompt wording, and package-manager ordering; this dossier occupies the same slot as Jest.
- **Default false:** preserves the current default scaffold and `--yes` output. Vitest is opt-in through the prompt or `--vitest`.
- **Shared placement prompt:** `unit-testing.location` is declared once for the `unit-testing` category and shown for every runner member (Node test, Bun test, Vitest, Jest, and future runners), not duplicated per runner. Generated samples keep `.test.*` in all placements; both `.test.*` and `.spec.*` are valid everywhere. The prompt asks location only, not suffix. Default `tests` preserves existing output.
- **No other questions:** config variant, environment, JSX runtime, test file contents, scripts, dependencies, `.gitignore`, and README contributions are derived from resolved answers; test file paths and relative imports derive from `unit-testing.location`. Asking anything else would create combinations the dossier does not test.
- **Flag rules:** no short alias. Passing both `--vitest` and `--no-vitest` is an error (`Conflicting options: --vitest and --no-vitest`), not last-one-wins. Both forms take no value. Combining `--vitest` with `--jest` is a test-runner category conflict (`Conflicting test runners: Jest and Vitest`; exact wording reconciled with [`jest`](./jest.md) in wrap-up). `--no-vitest` with `--jest` is consistent (Jest selected) and allowed. Other future test-runner flags conflict the same way. `--test-location <tests|colocated|src-tests>` takes a value (also `--test-location=value`), rejects other values with `Invalid test location "<value>"`, applies to all runners, and skips the prompt.
- **Derived values:** `vitest.config.js` variant follows `vue.enabled` (merge Vue config + `happy-dom`) and `react.enabled` / `react.minVersion` (Oxc JSX runtime), otherwise the plain `node` variant; test templates follow the resolved language/framework/JSX-runtime combination and `unit-testing.location`; Vue-only dependencies follow `vue.enabled`; `tsx` suppression and script replacement follow `vitest.enabled`; README entries and `.gitignore` follow `vitest.enabled`; scripts do not change with placement because Vitest discovers both `.test.*` and `.spec.*` in all placements.

## Package changes

### Dependencies

| Package               | Range     | Field             | Reason                                                                                                                                                                           | Condition                       |
| --------------------- | --------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `vitest`              | `^5.1.2`  | `devDependencies` | Test runner CLI, assertions, watch mode, and coverage orchestration.                                                                                                             | `vitest.enabled`                |
| `vite`                | `^8.4.4`  | `devDependencies` | Required non-optional peer of Vitest 5 and the transform/config loader behind `vitest.config.js`. Same range as the Vue dossier; identical declarations collapse to one entry.   | `vitest.enabled`                |
| `@vitest/coverage-v8` | `^5.1.2`  | `devDependencies` | V8 coverage provider required by `vitest run --coverage`; declares peer `vitest 5.1.2`. Declared explicitly so no post-generation install prompt appears.                        | `vitest.enabled`                |
| `@vue/test-utils`     | `^2.6.0`  | `devDependencies` | Official Vue component mounting library used by the generated `SayHi.vue` test. Peers are satisfied by `vue`.                                                                    | `vitest.enabled && vue.enabled` |
| `happy-dom`           | `^21.0.4` | `devDependencies` | DOM environment for mounting Vue components under Vitest; optional Vitest peer. Engines `node >=20.0.0`; chosen instead of `jsdom` 31 to avoid its Node `>=22.22.2` requirement. | `vitest.enabled && vue.enabled` |

Not declared:

- `@vitejs/plugin-react`: not needed; Vite 8 Oxc handles JSX and `oxc.jsx.runtime` in `vitest.config.js` matches the React dossier's automatic/classic runtime.
- `jsdom`: `happy-dom` is the selected DOM environment for Vue; React tests stay in the `node` environment with `react-dom/server`.
- `tsx`: the TypeScript, React, and Vue features contribute it only for the base Node.js test commands; enabling Vitest suppresses that contribution.
- `@vitest/ui`, `@vitest/browser`, browser providers, and `@vitest/coverage-istanbul`: out of scope.
- `typescript`, `vue`, `vite`, `@vitejs/plugin-vue`, `vue-tsc`, `react`, `react-dom`, `@types/react`, `@types/react-dom`: reused from their owning dossiers with identical ranges; no duplicate declarations.
- `@vue/compiler-dom` and `@vue/server-renderer`: supplied by `vue`'s dependencies and satisfy `@vue/test-utils` peers.

### package.json fields and scripts

| Field or script         | Value                                                                                         | Merge rule                                                                                                                                                                                                                                                                                            | Condition             |
| ----------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `scripts.test`          | `"vitest run"`                                                                                | Replace the base/TypeScript/React/Vue test command. Vitest owns the test-runner slot; error if another test-runner feature contributes a different runner (`Conflicting test runner: Vitest and <feature>`; a raw script conflict reports `Conflicting package.json field "scripts.test"`).           | `vitest.enabled`      |
| `scripts.test:watch`    | `"vitest"`                                                                                    | Add key. Vitest watches interactively and falls back to a single run in CI or non-TTY; conflict if another feature defines `test:watch` differently (`Conflicting package.json field "scripts.test:watch"`).                                                                                          | `vitest.enabled`      |
| `scripts.test:coverage` | `"vitest run --coverage"`                                                                     | Add key using `run` so it never hangs in watch mode; coverage is collected by the v8 provider into `coverage/`. Conflict if another feature defines `test:coverage` differently (`Conflicting package.json field "scripts.test:coverage"`).                                                           | `vitest.enabled`      |
| `devDependencies`       | Packages from the dependency table                                                            | Merge keyed by package. Error if another feature declares the same package with a different range (`Conflicting dependency "<name>"`). Identical ranges (`vite` with Vue) collapse to one entry.                                                                                                      | per package condition |
| `devDependencies.tsx`   | Suppressed from TypeScript/React/Vue contributions                                            | When `vitest.enabled`, no base test command invokes `tsx`, so the conditional `tsx` dev dependency is not added and the base `node --import tsx --test` / `node --test` / `bun test` script is replaced. Error if another feature requires `tsx` for a non-test purpose with a different declaration. | `vitest.enabled`      |
| `engines`               | Unchanged (`node >=20.17.0`, `bun >=1.1.0`)                                                   | This setup does not raise or lower the generated package's engine floor; Vitest 5 requires Node `^22.12 \|\| ^24 \|\| >=26`, so wrap-up must raise the base engine floor. See [Edge cases](#edge-cases).                                                                                              | always                |
| Other fields            | Unchanged (`type`, `exports`, `files`, `main`, `module`, `types`, `build`, `lint`, `prepare`) | Untouched; `vitest.config.js` carries Vitest configuration instead of a `vitest` key in `package.json`.                                                                                                                                                                                               | always                |

The generated JSON must keep deterministic formatting and key order so snapshots and dry-run comparisons are stable.

## Files and templates

| Target                                  | Source or content                                                                        | Variant condition                                                                                | Rendered                             | Notes                                                                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `vitest.config.js`                      | ESM config template with four variants (node, React automatic, React classic, Vue merge) | `vitest.enabled === true`                                                                        | Yes                                  | Closed variant selection; Vue variant merges the Vue-owned `vite.config.js`; React variant sets Oxc JSX runtime. No placement change.     |
| Test file(s) at `unit-testing.location` | Vitest test templates (`.js`, `.ts`, `.jsx`, `.tsx`)                                     | `vitest.enabled === true`; one variant per location × framework/language/JSX-runtime combination | No                                   | Replaces the base/TypeScript/React/Vue sample test content with the same behavior, using `vitest` assertions; Vue adds `SayHi.vue` mount. |
| `.gitignore`                            | Contribution adding `.vitest/`                                                           | `vitest.enabled === true`                                                                        | Yes, through the shared contribution | Ignore Vitest artifacts as recommended by the official guide; `coverage/` is already ignored by the base template.                        |
| `README.md`                             | Contribution to Requirements and Scripts sections                                        | `vitest.enabled === true`                                                                        | Yes, through the README contribution | Documents Vitest scripts, Node.js requirement, and `bun run test`; never text-patched.                                                    |

No platform-specific binary, setup file, `vitest.workspace.*`, browser config, or `vite.config.js` is generated by this setup.

### `vitest.config.js`

One logical target with a closed set of rendered variants. Shared fields derive from resolved answers; user input is never interpolated.

#### Node environment — plain JavaScript, TypeScript, and non-Vue projects

```javascript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
  },
});
```

#### React automatic runtime — `react.enabled && react.minVersion` in `17`, `18`, `19`

```javascript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: {
    jsx: {
      runtime: 'automatic',
    },
  },
  test: {
    environment: 'node',
  },
});
```

#### React classic runtime — `react.enabled && react.minVersion === '16.8'`

```javascript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: {
    jsx: {
      runtime: 'classic',
    },
  },
  test: {
    environment: 'node',
  },
});
```

- The explicit Oxc runtime matches the [`react`](./react.md) minimum-version matrix and the Rollup esbuild `jsx` setting. It makes new `.jsx` files work without a pragma under React 17+ and keeps React 16.8 on classic JSX. TypeScript projects keep their `tsconfig.json` `jsx` option; the Vitest config's runtime agrees with it.
- React tests remain in the `node` environment and render with `react-dom/server`; no DOM package or `@vitejs/plugin-react` is required.

#### Vue — `vue.enabled`

```javascript
import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config.js';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'happy-dom',
    },
  }),
);
```

- `mergeConfig` extends the Vue-owned `vite.config.js` so the existing `@vitejs/plugin-vue` plugin compiles `src/SayHi.vue` for tests without duplicating plugin configuration or editing `vite.config.js`. The same variant is used for JavaScript and TypeScript Vue projects because both `vite.config.js` variants export a plain config object.
- `vite.config.js` keeps owning the library build (`build.lib`, `external`, declarations); Vitest reads the merged config for test transforms and leaves the build output untouched. Verified with both the JavaScript and TypeScript Vue configs, including `unplugin-dts`.
- If a future Vue dossier changes `vite.config.js` to export a function, the template must switch to `defineConfig(configEnv => mergeConfig(viteConfig(configEnv), ...))` as documented by Vitest.
- `happy-dom` is required only for Vue because `@vue/test-utils`'s `mount` needs DOM APIs; plain, TypeScript, and React tests stay in `node`.

### Test templates

All generated test files import `{ describe, expect, test }` from `vitest` and use `expect(...)` assertions. The sample subject and renderer match the framework dossiers; only the assertion API and imports change.

**Placement variants:** generated sample filenames use `.test.*` in all three placements; `.spec.*` is equally valid and Vitest's default include pattern (`**/*.{test,spec}.?(c|m)[jt]s?(x)`) discovers both in all placements, so `vitest.config.js` and scripts do not change. Paths and relative imports change with `unit-testing.location`:

| Location    | Paths for generated samples (`.test.*`)                                                                                                                                                         | Import specifiers                                                                                                                       |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `tests`     | `tests/index.test.{js,ts,jsx,tsx}` (default; Vue stays `tests/index.test.*`)                                                                                                                    | `../src/index.js`, `../src/index`, `../src/index.jsx`/`../src/index`; Vue `../src/SayHi.vue` and `../src/greeting.js`/`../src/greeting` |
| `colocated` | Vanilla/TS/React `src/index.test.{js,ts,jsx,tsx}` beside `src/index.*`; Vue splits into `src/greeting.test.{js,ts}` beside `src/greeting.*` and `src/SayHi.test.{js,ts}` beside `src/SayHi.vue` | `./index.js`, `./index`, `./index.jsx`/`./index`; Vue `./greeting.js`/`./greeting` and `./SayHi.vue`                                    |
| `src-tests` | `src/__tests__/index.test.{js,ts,jsx,tsx}` (Vue stays `src/__tests__/index.test.*`)                                                                                                             | `../index.js`, `../index`, `../index.jsx`/`../index`; Vue `../SayHi.vue` and `../greeting.js`/`../greeting`                             |

The examples below show the default `tests/` placement; substitute the path and relative import from the table for the other placements. For Vue colocated projects, split the combined sample into a composable test (`src/greeting.test.*`, the `useGreeting` assertions) and a component test (`src/SayHi.test.*`, the `mount(SayHi, ...)` assertion).

Vanilla JavaScript (`tests/index.test.js`):

```javascript
import { describe, expect, test } from 'vitest';

import { sayHi } from '../src/index.js';

describe('sayHi', () => {
  test('greets the default name', () => {
    expect(sayHi()).toBe('Hello, World!');
  });

  test('greets a given name', () => {
    expect(sayHi('Ada')).toBe('Hello, Ada!');
  });
});
```

Vanilla TypeScript (`tests/index.test.ts`): same test, importing `sayHi` from `'../src/index'` (extensionless, matching the TypeScript dossier; `./index` colocated, `../index` in `src/__tests__/`); Vite resolves the `.ts` entry without `tsx` or a test transformer.

React automatic runtime (`tests/index.test.jsx`, minimum `17`/`18`/`19`; `tests/index.test.tsx` equivalent):

```jsx
// @jsxRuntime automatic
import { describe, expect, test } from 'vitest';
import ReactDOMServer from 'react-dom/server';

import { SayHi, useGreeting } from '../src/index.jsx';

function GreetingHarness({ name }) {
  return <span>{useGreeting(name)}</span>;
}

describe('React sample', () => {
  test('useGreeting builds the default greeting', () => {
    expect(ReactDOMServer.renderToStaticMarkup(<GreetingHarness />)).toBe(
      '<span>Hello, World!</span>',
    );
  });

  test('useGreeting builds a given greeting', () => {
    expect(ReactDOMServer.renderToStaticMarkup(<GreetingHarness name="Ada" />)).toBe(
      '<span>Hello, Ada!</span>',
    );
  });

  test('SayHi renders the greeting', () => {
    expect(ReactDOMServer.renderToStaticMarkup(<SayHi name="Ada" />)).toBe(
      '<span>Hello, Ada!</span>',
    );
  });
});
```

- Classic runtime (`react.minVersion` `16.8`) mirrors the React dossier: no `// @jsxRuntime automatic` pragma, `import React from 'react';` added so `React.createElement` is in scope, and the TSX harness uses `React.ReactElement`. The Vitest config sets `oxc.jsx.runtime: 'classic'`; `tsconfig.json` sets `"jsx": "react"`.
- React test imports follow placement: `../src/index.jsx`/`../src/index` in `tests/`, `./index.jsx`/`./index` colocated, and `../index.jsx`/`../index` in `src/__tests__/`.
- The React sample keeps `ReactDOMServer.renderToStaticMarkup` so one test template works across React 16.8–19 in the `node` environment without a DOM package.

Vue JavaScript (`tests/index.test.js`):

```javascript
import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';

import SayHi from '../src/SayHi.vue';
import { useGreeting } from '../src/greeting.js';

describe('Vue sample', () => {
  test('useGreeting builds the default greeting', () => {
    expect(useGreeting().value).toBe('Hello, World!');
  });

  test('useGreeting builds a given greeting', () => {
    expect(useGreeting('Ada').value).toBe('Hello, Ada!');
  });

  test('SayHi renders the greeting', () => {
    const wrapper = mount(SayHi, { props: { name: 'Ada' } });
    expect(wrapper.text()).toBe('Hello, Ada!');
  });
});
```

Vue TypeScript (`tests/index.test.ts`):

```typescript
import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';

import SayHi from '../src/SayHi.vue';
import { useGreeting } from '../src/greeting';

describe('Vue sample', () => {
  test('useGreeting builds the default greeting', () => {
    expect(useGreeting().value).toBe('Hello, World!');
  });

  test('useGreeting builds a given greeting', () => {
    expect(useGreeting('Ada').value).toBe('Hello, Ada!');
  });

  test('SayHi renders the greeting', () => {
    const wrapper = mount(SayHi, { props: { name: 'Ada' } });
    expect(wrapper.text()).toBe('Hello, Ada!');
  });
});
```

- Vue tests import `SayHi.vue` directly; `@vitejs/plugin-vue` (loaded through the merged `vite.config.js`) compiles the SFC, and `happy-dom` supplies the DOM needed by `mount`. `vue-tsc --noEmit` was verified to type-check this test with the existing `tsconfig.json` and `types: ["bun"]`. Imports follow placement: `../src/SayHi.vue`/`../src/greeting.js`/`../src/greeting` in `tests/`, `./SayHi.vue`/`./greeting.js`/`./greeting` colocated, and `../SayHi.vue`/`../greeting.js`/`../greeting` in `src/__tests__/`.
- Vue tests now cover both the composable and the SFC. For colocated Vue projects, the generated test splits into `src/greeting.test.*` (composable assertions) and `src/SayHi.test.*` (SFC mount assertion), both inside `src/` and type-checked by `vue-tsc`. This fulfills the coverage gap recorded as deferred in the [`vue`](./vue.md) dossier; Jest remains composable-only because `@vue/vue3-jest` does not support Jest 30.

### Exactly one winner

- `vitest.config.js` is rendered from one closed variant: plain `node` (Vue disabled, React disabled) | React automatic (`react.enabled` and minimum `17`/`18`/`19`) | React classic (`react.enabled` and minimum `16.8`) | Vue merge (`vue.enabled`). React and Vue are mutually exclusive, so at most one matches; zero or multiple matching variants is a configuration error.
- The logical test-file target has a path derived from `unit-testing.location` (`tests/index.test.*`, colocated `src/index.test.*` or Vue `src/greeting.test.*` + `src/SayHi.test.*`, or `src/__tests__/index.test.*`) and runner variants: the base `node:test` variants when `vitest.enabled === false`, and the Vitest variants when `vitest.enabled === true`, crossed with the language/framework variants owned by the TypeScript, React, and Vue dossiers (`.js`, `.ts`, `.jsx`, `.tsx`, React automatic/classic, Vue JS/TS). Exactly one file wins per generated target; zero or multiple winners is an error, and the tree never contains two sibling test files for one target. Colocated Vue+Vitest projects have two distinct logical targets (`greeting.test.*` and `SayHi.test.*`), each with exactly one winner.
- Test file composition must not text-patch framework templates: Vitest owns the test API/import layer and assertion style, while the framework feature supplies the sample subject and renderer. The contract can implement this as explicit Vitest template variants per location × framework/language/JSX-runtime combination or as structured test-template parts; whichever shape wrap-up chooses must keep one winner per target.
- `README.md` and `.gitignore` entries merge through structural contributions; duplicate or conflicting keys fail with the documented error.

## Shared-document contributions

- **package.json:** Vitest replaces `scripts.test`, adds `scripts.test:watch` and `scripts.test:coverage`, and contributes keyed `devDependencies`. It also contributes a **suppression/replacement** rule: when `vitest.enabled`, the base test script and the TypeScript/React/Vue `test` command overrides are not rendered, and their conditional `tsx` dependency is omitted. Conflicts fail with an error naming the field, package, or runner and both values, for example `Conflicting package.json field "scripts.test"`, `Conflicting package.json field "scripts.test:watch"`, `Conflicting package.json field "scripts.test:coverage"`, `Conflicting dependency "vitest"`, or `Conflicting test runner: Vitest and <feature>`.
- **.gitignore:** Add the line `.vitest/` to ignore Vitest artifacts/reports as recommended by the official guide. Merge as a line set: identical lines collapse; a conflicting negation or pattern fails with `Conflicting .gitignore entry "<entry>"`. `coverage/` is already present in the base template and is not re-added.
- **Git hooks:** No contribution. Husky's optional pre-push quality hook consumes the existing `test` script through the package manager; because `test` is `vitest run`, it exits instead of entering watch mode. Vitest adds no `prepare` or `.husky/*` content.
- **lint-staged:** No contribution from this feature. A future lint-staged dossier may run `vitest related --run` (with `--run` so it exits, per Vitest's CLI guide) or the `test` script; Vitest adds no staged-file command.
- **Build config:** No contribution to `rollup.config.js` or to Vue's build configuration. `vitest.config.js` is separate; for Vue it only merges `vite.config.js` via `mergeConfig` and never edits the Vue-owned file. Error if another feature writes `vitest.config.js`, adds a conflicting Vitest config contribution, or expects Vitest to modify `vite.config.js` or `rollup.config.js`.
- **Test setup:** Vitest owns the test-runner slot for `scripts.test`, `test:watch`, `test:coverage`, `tsx` suppression, `vitest.config.js`, and the test API/template variants at the path(es) resolved from `unit-testing.location`. It composes with the framework sample templates (React renderer, Vue SFC and composable) without changing what those tests assert; Vitest's default include pattern covers `.test.*` and `.spec.*` in all placements, so `vitest.config.js` and scripts need no location change. Error if another feature replaces the test runner, writes `vitest.config.js`, defines a conflicting test file target/variant, or requires the base test command alongside Vitest.
- **README:** Contribute structured entries:
  - Requirements note: Vitest 5 requires Node.js 22.12 or newer (the 22, 24, and 26+ lines) to run the test scripts, including in Bun-generated projects; with Bun, use `bun run test` instead of `bun test`.
  - Scripts list: `test` (`# run the tests with Vitest`), `test:watch` (`# run tests in watch mode`), and `test:coverage` (`# run tests with coverage`), using the base README's package-manager invocation style (`{{packageManager}} run test`, `{{packageManager}} run test:watch`, `{{packageManager}} run test:coverage`). For Bun these must render `bun run test`, not `bun test`.
  - The base README template currently interpolates a single `{{testCommand}}` line; it must expose the scripts list and requirements as structured contributions so Vitest can replace the test entry, add the other scripts, and add the Node.js/Bun note without text patching. Duplicate script keys fail naming the key.

## Relations and ordering

- **Requires:** the core package scaffold and shared-document merge support for `package.json` scripts/devDependencies, test-runner replacement/suppression, test file variants, `.gitignore` lines, and README scripts/requirements. Vue projects also read the Vue-owned `vite.config.js`; plain/React projects need no Vite config.
- **Implications:** enabling Vitest replaces the base `node:test`/`bun test` commands and suppresses the conditional `tsx` dependency. `--help`/next-step output should show `test`, `test:watch`, and `test:coverage` for Vitest projects (deferred to wrap-up).
- **Conflicts:** `--vitest` with `--no-vitest`; `--vitest` with `--jest` or any future test runner (single-choice unit-testing category; both replace the base runner and cannot layer); another feature writing `vitest.config.js` or a conflicting test-file target path for the same project; conflicting `scripts.test`/`test:watch`/`test:coverage`/dependency ranges.
- **TypeScript interaction:** reads `typescript.enabled`. Vite transforms `.ts` tests and source without `tsx` or a transformer dependency; suppresses `tsx` and replaces the Node test command (`node --import tsx --test ...`). `tsconfig.json` is unchanged and includes `src/` and `tests/`, so tests in all placements (`tests/`, colocated `src/`, `src/__tests__/`) are type-checked; it needs no `vitest/globals` types because tests import from `vitest`; `tsc --noEmit` (`type-check`) checks tests and passed with Vitest imports in a probe. Reuses the TypeScript dossier's `typescript ~6.0.3` only for type-checking and does not redeclare `@types/node`; Vitest 5's optional `@types/node` peer expects `^22.0.0 || >=24.0.0`, while the TypeScript dossier currently declares `^20.19.43`, so wrap-up must bump `@types/node` when raising the base engine floor.
- **ESLint interaction:** reads nothing; no ESLint preset change is required. Generated tests import from `vitest`, so no Vitest globals are introduced into `eslint.config.mjs` or `tsconfig.json#types`. `vitest.config.js` and test files should lint cleanly under `eslint-config-any`; the exact import ordering and formatting of generated templates are finalized by wrap-up against the shared ESLint config. `.vitest/` is gitignored through the `.gitignore` contribution.
- **React interaction:** reads `react.enabled` and `react.minVersion`. Uses the `node` environment and `react-dom/server` rendering (no jsdom); sets `oxc.jsx.runtime` to `'automatic'` for minimum `17`/`18`/`19` and `'classic'` for `16.8`; adds no `@vitejs/plugin-react`. React's `tsx` test loader contribution is suppressed; React's `build`, `react`/`react-dom`/`@types/*`, and Rollup contributions are unchanged. `vite` is added as a Vitest peer dependency even though React packages still build with Rollup.
- **Vue interaction:** reads `vue.enabled`, `typescript.enabled`, and `unit-testing.location`. Generates `vitest.config.js` with `mergeConfig(viteConfig, ...)` and `test.environment: 'happy-dom'`, reusing `@vitejs/plugin-vue` from `vite.config.js`; adds `@vue/test-utils ^2.6.0` and `happy-dom ^21.0.4`; reuses Vue's `vite ^8.4.4` (same range collapses); suppresses Vue's `tsx` contribution when Vitest is enabled. Generated tests mount `SayHi.vue` and test the composable, closing the SFC coverage gap the Vue dossier deferred to a test-framework feature; for colocated Vue projects this splits into `src/greeting.test.*` and `src/SayHi.test.*` importing `./greeting.*`/`./SayHi.vue` (directory placements keep one `index.test.*` importing `../src/...` or `../...`). Vue's Vite build, `vue-tsc` type-check, and declarations are unaffected; verify colocated tests do not enter Vite build or declaration output. Jest remains composable-only for Vue.
- **Husky interaction:** Husky's `quality` pre-push hook runs `{{packageManager}} run test`, which now invokes `vitest run` and exits; the separate `test:watch` script is never invoked by Husky. Vitest does not require Husky or Git and adds no hook or change to hook ordering.
- **Prompt order:** `vitest.enabled` shares the test-runner slot after `typescript.enabled`, framework prompts (`react.enabled`/`react.minVersion`/`vue.enabled`), and `eslint.enabled`/`eslint.preset`, and before `git` → `husky.enabled`/`husky.hooks`, followed immediately by the shared `unit-testing.location` prompt; see [Prompts](#prompts). Wrap-up reconciles this with the single-choice test-framework category, the shared placement prompt, and the Jest dossier's slot.
- **Derived values:** config variant (node / React automatic / React classic / Vue merge) follows `vue.enabled`, `react.enabled`, and `react.minVersion`; dependency set and `tsx` suppression follow `vitest.enabled` plus `vue.enabled`; scripts, `.gitignore`, and README entries follow `vitest.enabled`; test template variants follow the resolved language/framework/JSX-runtime combination.

## Commands and post-install

- No scaffold-time command is added. The command sequence stays `git init` (when enabled) followed by `<manager> install` (when enabled). Vitest does not run during generation and does not auto-fix files.
- No `prepare` script or hook is added by Vitest.
- Generated scripts:
  - `test`: `vitest run` — single run; safe for CI and Husky's pre-push hook.
  - `test:watch`: `vitest` — watch mode interactively; Vitest automatically runs once in CI or a non-TTY environment.
  - `test:coverage`: `vitest run --coverage` — single run with V8 coverage into `coverage/` (`@vitest/coverage-v8` installed).
- Next-step output should show `<manager> run test`, `<manager> run test:watch`, and `<manager> run test:coverage` when Vitest is enabled. This is a CLI output change deferred to wrap-up.
- If install is declined, files are still written; `test`, `test:watch`, and `test:coverage` fail with the package manager's missing-binary error until dependencies are installed. The generated README documents the install command.
- If Git is declined or unavailable, nothing changes: Vitest adds no hooks, prepare step, or Git-dependent behavior.
- Dry-run lists `vitest.config.js`, the selected test file(s) at their resolved `unit-testing.location` path(s), `.gitignore`/`README.md` contribution changes, and the normal commands (`git init`, `<manager> install`); it must not spawn `vitest`, `vite`, or `node` and must not create `coverage/` or `.vitest/`.

## Edge cases

- **`--yes`, explicit flags, and non-TTY:** `--yes` alone leaves Vitest disabled and preserves current output, with the shared placement default `tests` when a test runner is active. `--vitest --yes` enables Vitest with the derived defaults: `node` environment and plain config for JS/TS, React Oxc runtime automatic for default React 19 (`classic` for minimum 16.8), Vue merge config with `happy-dom` and Vue Test Utils, and `tests/` placement. `--no-vitest` forces disabled and conflicts with `--vitest` (`Conflicting options: --vitest and --no-vitest`). `--vitest --jest` fails as a test-runner category conflict; `--no-vitest --jest` selects Jest. A non-TTY run without `--yes` still fails with the existing actionable message; a non-TTY run with `--yes --vitest` works with no prompts. `--test-location` overrides the placement default and skips the placement prompt; invalid values fail with `Invalid test location "<value>"`.
- **Test placement prompt, flags, and naming:** the shared `unit-testing.location` follow-up is shown for Vitest after runner selection and for every other test runner. `tests` (default) keeps `tests/index.test.*`; `colocated` places tests beside the resource (`src/index.test.*` for vanilla/TS/React; Vue splits into `src/greeting.test.*` and `src/SayHi.test.*`) importing `./...`; `src-tests` places `src/__tests__/index.test.*` importing `../...`. Generated samples always use `.test.*`; `.spec.*` is accepted in every placement. Vitest's default include pattern discovers both suffixes anywhere in the project (excluding default ignores such as `node_modules` and `dist`), so scripts and `vitest.config.js` are unchanged by placement. `--test-location` may be combined with `--vitest`/`--no-vitest`; location never changes dependencies or scripts.
- **Dependencies not installed:** generated `vitest.config.js`, tests, `.gitignore`, and scripts are valid; running tests fails until install runs. Vitest, Vite, and `@vitest/coverage-v8` are declared explicitly, and Vue adds `@vue/test-utils` and `happy-dom` so package managers with strict peer resolution resolve them deterministically (no reliance on peer auto-install).
- **Git declined or unavailable:** no effect; no hooks, no prepare script, no extra Git behavior.
- **Node.js requirement and Bun package manager:** Vitest 5 officially requires Node.js `^22.12.0 || ^24.0.0 || >=26.0.0` and Vite 8 requires Node `^20.19.0 || >=22.12.0`. Even in Bun-generated projects, `bun run test` resolves the local Vitest bin and was observed executing through Node.js 26.15.0 (the bin's shebang); direct `bun node_modules/vitest/vitest.mjs run` also passed on Bun 1.4.5 but is not the generated invocation and is not officially supported for coverage. Bun's built-in test runner is `bun test`, which must not be used for Vitest projects; the README instructs `bun run test`, `bun run test:watch`, and `bun run test:coverage`. The package runtime remains dual-runtime; only the test scripts require Node.
- **Module system and package manager differences:** the generated package is ESM (`"type": "module"`), and `vitest.config.js` is ESM on Node.js and Bun. `vitest.config.js` uses `defineConfig` from `vitest/config`; Vue's variant imports `vite.config.js` (also ESM). npm, pnpm, yarn, and Bun resolve local binaries through their script runner. Yarn Berry Plug'n'Play has no `node_modules` and is not targeted; the generated scripts assume classic `node_modules` resolution.
- **Engine lines and @types/node:** the template declares `engines.node >=20.17.0` and `engines.bun >=1.1.0`. Vitest 5 requires Node 22.12+/24+/26+ (23 and 25 excluded), so generated tests will not run on Node.js 20.17–22.11. This feature leaves `engines` unchanged; wrap-up must raise `engines.node` to at least `>=22.12.0` (suggest `>=22.13.0` to match this repository) and bump the TypeScript dossier's `@types/node` to the Node 22 line (for example `^22.20.8`) so Vitest's optional `@types/node ^22.0.0 || >=24.0.0` peer is satisfied. Happy-dom requires Node `>=20`; jsdom 31 (`^22.22.2 || ^24.15.0 || >=26.0.0`) was deliberately avoided.
- **Vitest version drift:** we stay on the 5.x line (`^5.1.2`). Vitest 5 requires Vite `>=6.4.0` (declared `^8.4.4`) and Node 22.12+; Vite 8 uses Oxc for JSX/TS transformation, which differs from older esbuild-based Vite handling. Recheck `oxc.jsx.runtime`, Vue `mergeConfig`, and coverage peers when moving Vitest or Vite majors. Vitest 4.1.12 remains the fallback if the base engine floor must stay at Node 20.17, but it is not selected.
- **TypeScript and `tsx` suppression:** Vitest transforms `.ts`/`.tsx` through Vite and does not type-check during test runs; `type-check` (`tsc --noEmit`, or `vue-tsc --noEmit` for Vue) remains the type gate and checks tests importing `vitest` types. `tsx` is suppressed; no `vitest/globals` compiler type is needed because tests import explicitly. Verified `tsc --noEmit` with Vitest imports and `vue-tsc --noEmit` for a Vue TypeScript test importing `@vue/test-utils`, `vitest`, and `SayHi.vue`.
- **React runtime details:** generated React tests keep `renderToStaticMarkup`, so they need no DOM under the `node` environment and work on React 16.14 through 19.3.1. Automatic minimums (`17`/`18`/`19`) use `oxc.jsx.runtime: 'automatic'` and keep `// @jsxRuntime automatic` on JS test/source files from the React dossier; classic `16.8` uses `'classic'`, imports `React` in JS/TSX files, and relies on `tsconfig.json` `"jsx": "react"` when TypeScript is enabled. `@vitejs/plugin-react` is intentionally omitted; if future React features (Fast Refresh, React Compiler, etc.) are needed, wrap-up can reconsider adding it.
- **Vue SFC and merge details:** `vitest.config.js` imports and merges `vite.config.js` with `mergeConfig` (plain object exports in both JavaScript and TypeScript Vue variants); `build.lib` is present in the merged config but ignored by the test runner, and `@vitejs/plugin-vue` compiles SFCs during tests. `happy-dom` provides `window`/`document` for `mount`. Tests import `SayHi.vue` and `src/greeting.*` relative to the selected placement (`../src/...`, `./...`, or `../...`); they do not need a separate setup file. For colocated Vue projects, the combined sample splits into `src/greeting.test.*` and `src/SayHi.test.*`, both under `src/` and type-checked by `vue-tsc`. If Vue's config later exports a function, use Vitest's function-form `mergeConfig` example. Vue SFC tests are now covered; Jest retains the composable-only limitation.
- **Test placement and existing configs:** `tsconfig.json` includes both `src/` and `tests/`, so colocated and `src/__tests__/` tests are type-checked without changing the config; `vitest.config.js` needs no `include` change because Vitest's default patterns match `.test.*` and `.spec.*` in all placements and default ignores exclude build output. Rollup/Vite build entries follow `src/index.*` only, so colocated test files are not bundled or published (`files: ["dist"]`); wrap-up must verify declaration bundling (`rollup-plugin-dts`/`unplugin-dts`) still excludes test files when colocated under `src/`. No `.gitignore`, README, or package-manager configuration changes for placement.
- **Coverage and `.vitest/` artifacts:** `test:coverage` uses the default V8 provider and writes reports to `coverage/` (HTML/text/clover/json by default), which the base `.gitignore` already ignores. `@vitest/coverage-v8` must remain version-matched to Vitest (`5.1.2` exact peer); both scripts use the same `^5.1.2` range so a single version resolves. Vitest recommends ignoring `.vitest/` for generated artifacts/reports; the feature contributes that line even though a basic run creates no directory. No coverage thresholds or gates are configured. Coverage through the generated scripts was verified on Node.js; direct V8 coverage under Bun is documented as unsupported.
- **ESLint and lint of generated files:** tests import `describe`/`expect`/`test` from `vitest`, so no globals environment is needed and the ESLint dossier's presets remain valid. `vitest.config.js` and test files should lint cleanly under `eslint-config-any`; import ordering and formatting of generated templates are finalized by wrap-up against the shared ESLint config. `.vitest/` is added to `.gitignore`; if ESLint ever scans generated Vitest artifacts, wrap-up should ensure the ESLint ignore list covers them.
- **Conflicting or missing features:** `jest` and any future test-runner feature conflict as a single-choice category. Vitest composes with TypeScript, ESLint, React, Vue, and Husky without requiring them. A feature that writes `vitest.config.js`, modifies `vite.config.js` for tests, defines `scripts.test:watch`/`test:coverage`, supplies a conflicting test-file target path, or supplies a conflicting `tsx` requirement fails with the documented conflict errors instead of silently overwriting.

## Acceptance criteria

- **Minimal generated project:** `create-js-pkg demo --vitest --yes --no-install --no-git` creates `vitest.config.js` with `defineConfig({ test: { environment: 'node' } })` (imported from `vitest/config`), replaces `tests/index.test.js` with the Vitest vanilla test at the default `tests/` placement, sets `scripts.test` to `vitest run`, `scripts.test:watch` to `vitest`, and `scripts.test:coverage` to `vitest run --coverage`, declares `vitest ^5.1.2`, `vite ^8.4.4`, and `@vitest/coverage-v8 ^5.1.2` (no `tsx`, `@vitejs/plugin-react`, `happy-dom`, or `@vue/test-utils`), adds `.vitest/` to `.gitignore`, and updates `README.md` with the Vitest scripts, Node.js 22.12+ test requirement, and `bun run test` note. No other files are added.
- **Default stays unchanged:** `create-js-pkg demo --yes --no-install --no-git` and `create-js-pkg demo --no-vitest --yes --no-install --no-git` produce exactly the current vanilla JavaScript tree, scripts, and `package.json` with the base `node:test` test and runtime-dependent test command, and no `vitest.config.js` or `.vitest/` entry.
- **Config variants:** `--typescript --vitest` renders the plain `node` config; `--react --vitest` renders `oxc.jsx.runtime: 'automatic'` and the `node` environment; `--react --react-min-version 16.8 --vitest` renders `oxc.jsx.runtime: 'classic'`; `--typescript --react --vitest` renders the automatic config; `--vue --vitest` and `--typescript --vue --vitest` render the Vue merge config importing `./vite.config.js` and setting `environment: 'happy-dom'`. Vue projects add `@vue/test-utils ^2.6.0` and `happy-dom ^21.0.4` and a single `vite ^8.4.4`; non-Vue projects add `vite ^8.4.4` for Vitest. Configs and scripts do not change with test placement.
- **Test placement variants:** `--test-location tests`/`--yes` keeps `tests/index.test.*`; `--test-location colocated` writes beside the resource (`src/index.test.*` importing `./index.*`/`./index` for vanilla/TS/React; Vue splits into `src/greeting.test.*` importing `./greeting.*`/`./greeting` and `src/SayHi.test.*` importing `./SayHi.vue`); `--test-location src-tests` writes `src/__tests__/index.test.*` importing `../index.*`/`../index` (Vue `../SayHi.vue` and `../greeting.*`/`../greeting`). Both `.test.*` and `.spec.*` are accepted in all placements and discovered by Vitest defaults; `vitest.config.js` and scripts are unchanged; invalid `--test-location` values fail. Default `--yes` without the flag uses `tests`.
- **Generated project works:** after install on Node.js 22.12+/24+/26+ (verified on Node.js 26.15.0), `npm run test`, `npm run test:watch` (non-interactive/CI single run or interactive watch), and `npm run test:coverage` pass for JavaScript, TypeScript, React (automatic and classic, JS and TS), and Vue (composable and `SayHi.vue` mount) samples across `tests/`, colocated, and `src/__tests__/` placements; coverage writes `coverage/` and is ignored by Git. In Bun-generated projects, `bun run test`, `bun run test:watch`, and `bun run test:coverage` work with Node.js installed and use the generated scripts (`bun test` is never used). With TypeScript, `type-check` still passes alongside Vitest in all placements and `tsx` is absent from `package.json`; with React, tests run in the `node` environment with `ReactDOMServer`; with Vue, `vue-tsc --noEmit` passes and tests mount the SFC (colocated split files included); with ESLint, `lint` exits 0; colocated tests stay out of build output/dist.
- **Combined with related features:** shared-document merges preserve other features' scripts, dependencies, README entries, tsconfig, build config, hooks, and `.gitignore` lines. The base/TypeScript/React/Vue test commands and `tsx` dependency are suppressed when Vitest is enabled; `scripts.test`, `test:watch`, `test:coverage`, duplicate test-runner selection, conflicting test-file target paths, and conflicting dependency ranges throw the documented errors. With Husky + `quality`, the generated pre-push hook runs the non-watch Vitest `test` script and exits. With ESLint, no Vitest globals or ESLint config changes are required. With Vue, the merged Vite config reuses `@vitejs/plugin-vue` without editing `vite.config.js`.
- **Dry-run output:** `--dry-run --vitest` lists `vitest.config.js`, the Vitest test file(s) at the resolved placement path(s), and the existing files plus the `.gitignore`/`README.md` contributions, with the normal commands (`git init`, `<manager> install`), writes nothing, and spawns nothing. `--vitest --yes --no-install --no-git` produces a plan with no commands.
- **Automated tests:** unit tests cover `vitest.enabled` default false, `--vitest`, `--no-vitest`, conflicting flags, conflicting test-runner flags with Jest, `--yes` variants, non-TTY behavior, the shared `unit-testing.location` prompt (`tests` default, `colocated`, `src-tests`, `--test-location`, invalid values), path/import variants for all placements including Vue's colocated split, acceptance of both `.test.*` and `.spec.*`, all `vitest.config.js` variants (plain, React automatic/classic, Vue merge), all Vitest test template variants for base/TypeScript/React/Vue and both JSX runtimes, package.json script/dependency contributions, `tsx` suppression, conditional Vue dependencies, `.gitignore` contribution, README contributions, variant-winner errors, and test-runner conflict errors. Shared-merge tests cover success and every conflict message. Integration tests generate plain JS/TS, React JS/TS (automatic and 16.8 classic), and Vue JS/TS projects with Vitest across all placements, assert file trees/contents and deterministic JSON, and run tests and coverage on Node.js and through Bun's package-manager script runner; verify `tsc --noEmit`/`vue-tsc --noEmit`, `happy-dom` Vue mounting, merged `vite.config.js` transform, and build/declaration exclusion of colocated tests.

## Open questions

None remaining after the design session:

- Version line: Vitest 5.1.2 (latest stable), with the generated Node engine floor and `@types/node` major raised during wrap-up; Vitest 4.1.12 was the Node 20-preserving alternative.
- Vue SFC tests: `@vue/test-utils` with `happy-dom` (official Vue mounting library; avoids jsdom's higher Node floor).
- Scripts: `test` = `vitest run` (non-watch for Husky/CI), `test:watch` = `vitest`, `test:coverage` = `vitest run --coverage`.
- Config: always generate `vitest.config.js`; Vue variant merges `vite.config.js` via `mergeConfig` and sets `happy-dom`; React variant sets Oxc JSX runtime; plain/TS use the `node` environment.
- Coverage: default V8 provider with explicit `@vitest/coverage-v8`; no thresholds or gates.
- React: keep SSR tests in the `node` environment without `@vitejs/plugin-react`, using Oxc JSX runtime configuration.
- Test API: explicit imports from `vitest`, no globals and no ESLint/tsconfig globals changes.
- Test placement: shared follow-up prompt `unit-testing.location` for every test runner with `tests/` default, beside source (`colocated`), and `src/__tests__/` (`src-tests`); flag `--test-location`; generated samples use `.test.*` and both `.test.*`/`.spec.*` are accepted in every placement; Vitest discovers both by default so config and scripts stay unchanged; Vue colocated splits into `src/greeting.test.*` and `src/SayHi.test.*`.

## Wrap-up handoff

- **Shared wiring or registry edits deferred to wrap-up:**
  - Add the Vitest feature descriptor, `vitest.config.js` variants (plain, React automatic, React classic, Vue merge), Vitest test templates, `.gitignore` `/.vitest/` contribution, README contributions, and mirrored tests at the contract-defined paths; this session adds only this dossier.
  - Register `--vitest` / `--no-vitest` and the shared `--test-location <tests|colocated|src-tests>` in `src/args.ts` and `HELP_TEXT`, including conflicting-flags, invalid-location, and test-runner category conflict errors; update `README.md` options and examples.
  - Implement the shared `unit-testing.location` follow-up prompt once for the `unit-testing` category (shown after runner selection for every member; default `tests`; `--yes`/non-TTY `tests`), and make test template paths/imports derive from it. Update prompt ordering, config, and authored specs.
  - Insert `vitest.enabled` in the test-runner slot after framework and ESLint prompts and before Git/Husky; update `src/scaffold/prompts.ts`, `src/scaffold/config.ts`, and authored specs. Model the unit-testing category as single-choice with Jest and the base runner.
  - Add shared-document support for replacing `scripts.test` via a test-runner slot, adding `scripts.test:watch` and `scripts.test:coverage`, suppressing the base/TypeScript/React/Vue test commands and conditional `tsx` dependency when Vitest is enabled, composing Vitest test API templates with framework sample templates for one winner per test target, `.gitignore` line contributions, and README scripts/requirements contributions.
  - Convert the base README template's `{{testCommand}}` line and Scripts section into structured script entries so Vitest can replace the test entry, add `test:watch`/`test:coverage`, and add the Node.js/Bun note; preserve current output when Vitest is disabled.
  - Include `test`, `test:watch`, and `test:coverage` in next-step output when Vitest is enabled; update dry-run output to list `vitest.config.js`, Vitest test files, and `.gitignore`/README contributions without spawning `vitest`, `vite`, or `node`.
  - Update `.agents/context/architecture.md`, `docs/architecture.md`, `docs/specs/`, and `README.md` once implemented; keep this dossier linked from the tooling docs and mark it `implemented` after acceptance criteria pass.
- **Cross-tool reconciliation needed:**
  - Base engines and TypeScript: raise generated `engines.node` to at least `>=22.12.0` (suggest `>=22.13.0` matching this repository) and bump `@types/node` from `^20.19.43` to the Node 22 line (for example `^22.20.8`) to satisfy Vitest 5's optional peer; update the base README requirement bullet if the engine floor changes. This also interacts with `eslint-config-any`'s `node >=22` and Vite 8's `^20.19 || >=22.12`.
  - Jest / test-runner category: reconcile the single-choice unit-testing category, prompt wording/order, flag conflicts (`--jest --vitest`), and the `Conflicting test runners: Jest and Vitest` message. Both dossiers occupy the same prompt slot and replace the base runner. Jest remains composable-only for Vue; Vitest adds SFC tests. Add the shared placement prompt after the runner slot and align with Node test/Bun test dossiers.
  - Vue: update the Vue dossier's "test frameworks (future)" notes to record that Vitest now adds `@vue/test-utils` + `happy-dom`, merges `vite.config.js`, reuses `@vitejs/plugin-vue` and `vite ^8.4.4`, tests `SayHi.vue`, and suppresses `tsx`; keep Vitest's `vite.config.js` merge compatible with any future Vue config changes (including function-form config). Coordinate test placement: Vue colocated splits into `src/greeting.test.*` (composable) and `src/SayHi.test.*` (component); directory placements keep one `index.test.*` file; TypeScript/Vue test templates must be location-aware for imports.
  - Test placement across dossiers: implement the shared `unit-testing.location` prompt, `--test-location` flag, path/import variants, and `.test`/`.spec` acceptance consistently in [`bun-test`](./bun-test.md), [`node-test`](./node-test.md), [`jest`](./jest.md), Vitest, and framework test templates. Verify colocated tests stay out of Rollup/Vite builds and declaration bundles.
  - React: suppress React's `tsx` contribution; set Oxc JSX runtime automatic/classic from `react.minVersion`; keep SSR `ReactDOMServer` tests in the `node` environment without `@vitejs/plugin-react` or jsdom; React's Rollup build remains unchanged while `vite ^8.4.4` is added as a Vitest peer dependency.
  - TypeScript: suppress `tsx` when Vitest is enabled; keep `typescript ~6.0.3` reused only for type-checking; ensure tests importing `vitest` type-check with `tsconfig.json` unchanged; update `@types/node` major with the base engine raise.
  - ESLint: confirm generated `vitest.config.js` and test files lint cleanly with `eslint-config-any`; no Vitest globals are needed because tests import from `vitest`. Decide during wrap-up whether a future `vitest` ESLint layer is worth adding (ESLint dossier deferred test-runner presets).
  - Husky: confirm the `quality` pre-push hook picks up the non-watch Vitest `test` script; no hook changes needed. A future lint-staged dossier may use `vitest related --run` if desired.
  - README/base template: restructure the base README's test command/scripts into structured contributions and preserve current output when Vitest is disabled; keep Bun's `bun run test` distinction in the Vitest contribution.
- **Blockers:**
  - No accepted composable-feature contract exists yet: specs [0001](../specs/0001-scaffolding-mvp.md) and [0002](../specs/0002-guided-prompts.md) and ADRs [0001](../adr/0001-scaffolding-architecture.md)–[0003](../adr/0003-guided-prompts-and-git-identity.md) describe one fixed `vanilla-js` template. Implementation must wait for that contract and stays `designed` until then.
- **Suggested atomic commits:**
  1. `docs(tooling): design Vitest tool setup`
  2. `feat(tools): add Vitest feature descriptor, config variants, and test templates` (with rendering tests)
  3. `feat(cli): add Vitest flags and enable prompt` (with args, prompt, test-runner conflict, and non-TTY tests)
  4. `feat(scaffold): merge Vitest scripts, dependencies, test-runner slot, gitignore, and README contributions` (with merge/suppression and generated-output integration tests)
  5. `docs: document the Vitest setup` (README, architecture map, spec updates, engine floor decision, dossier status)
