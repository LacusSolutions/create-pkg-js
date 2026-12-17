# Jest setup

- **Slug:** `jest`
- **Status:** `designed`
- **Kind:** `test`
- **Requires:** none (composes with the base package scaffold and optionally [`typescript`](./typescript.md), [`eslint`](./eslint.md), [`react`](./react.md), [`vue`](./vue.md), and [`husky`](./husky.md))
- **Conflicts with:** any other test-runner feature (for example a future `vitest`): the unit-testing category is single-choice, and Jest replaces the base `node:test` / `bun test` setup rather than layering on it
- **Last verified:** 2026-12-17

## Purpose

Selecting this setup replaces the generated package's `node:test` / `bun test` runner with [Jest](https://jestjs.io/) 30 in ESM mode:

- `jest.config.js` is generated at the package root. Plain and TypeScript projects use the `node` test environment; React projects use `jsdom` (`jest-environment-jsdom`) so component tests can use the DOM. TypeScript projects transform `.ts`/`.tsx` through `ts-jest`; JavaScript React projects transform `.jsx` through `babel-jest` with Babel 7.
- Generated tests import `describe`, `expect`, and `test` from `@jest/globals` instead of `node:test` and `node:assert/strict`. The sample content for every language/framework combination (vanilla, React automatic/classic JSX, Vue composable) is preserved, only the assertion API changes.
- `package.json` gains `jest` and `@jest/globals` as dev dependencies, conditionally `ts-jest`, `jest-environment-jsdom`, and the Babel 7 React packages, and replaces `scripts.test` with the Node ESM invocation `node --experimental-vm-modules node_modules/jest/bin/jest.js`. It also adds `scripts.test:coverage` with `--coverage`.
- The runtime-dependent base/TypeScript/React/Vue `test` commands and the conditional `tsx` dependency are suppressed because Jest owns the test runner; `ts-jest` and `babel-jest` compile tests instead.
- Test placement is asked by the shared `unit-testing.location` follow-up prompt for every test runner: `tests/` at the project root (default), beside source files (`src/foo.ts` → `src/foo.test.ts`; `.spec.*` is also accepted), or `src/__tests__/`. Generated samples use `.test.*` in every placement; Jest's default `testMatch` discovers both `.test.*` and `.spec.*` anywhere, including source directories and `src/__tests__/`. Jest configs and scripts need no placement change.
- `README.md` documents the Jest test scripts and notes that Node.js is required to run them, including in Bun-generated projects.

When this setup is not selected, the generated project stays byte-for-byte identical to the output without it.

Out of scope: Vitest or other runners (future test-framework feature, mutually exclusive), CommonJS mode, Jest coverage thresholds or coverage gates, HTML/jsdom snapshot testing policies, Vue SFC tests (see Edge cases), a watch script (`--watch` is passed directly), CI workflow generation, editor integrations, running Jest during scaffolding, and auto-fixing generated files. ESLint presets for Jest are not added by this dossier; generated tests import from `@jest/globals` so no Jest globals are needed.

No runtime modules are added in this session because the composable-feature contract does not exist yet. This dossier is the implementation handoff for that contract.

## References

Official documentation and package metadata checked on 2026-12-17:

- [Jest — Getting started](https://jestjs.io/docs/getting-started) — TypeScript support via Babel (`babel-jest` + `@babel/preset-env` + `@babel/preset-typescript`) or `ts-jest`, `@jest/globals` vs `@types/jest` typing, and the warning that Jest is not supported by Vite due to Vite plugin incompatibilities.
- [Jest — ECMAScript Modules](https://jestjs.io/docs/ecmascript-modules) — ESM requires `node --experimental-vm-modules` (Jest's ESM support is experimental); on Windows the docs suggest `cross-env` for `NODE_OPTIONS`; files are treated as ESM from `package.json#type`/`.mjs`; `extensionsToTreatAsEsm` opts `.ts`/`.tsx` into ESM; ESM tests must import `jest`-related APIs from `@jest/globals`.
- [Jest — Configuration](https://jestjs.io/docs/configuration) — `testEnvironment` defaults to `node`; `extensionsToTreatAsEsm`; `moduleNameMapper`; `transform`; jsdom environment is a separate package since Jest 28 and needs `jest-environment-jsdom`.
- [`jest` npm metadata](https://registry.npmjs.org/jest) — `latest` `30.5.2`, `next` `30.0.0-rc.1`; engines `node ^18.14.0 || ^20.0.0 || ^22.0.0 || >=24.0.0`; optional peer `node-notifier`; pulls `jest-cli`, `@jest/core`, `@jest/types`.
- [`ts-jest` npm metadata](https://registry.npmjs.org/ts-jest) — `latest` `29.4.15`; peers `jest ^29.0.0 || ^30.0.0`, `typescript >=4.3 <7`, `babel-jest`/`@babel/core`/`@jest/types`/`@jest/transform` optional; engines `node ^14.15.0 || ^16.10.0 || ^18.0.0 || >=20.0.0`.
- [`jest-environment-jsdom` npm metadata](https://registry.npmjs.org/jest-environment-jsdom) — `30.5.2`; optional peer `canvas ^3.0.0`; depends on `jsdom ^26.1.0`.
- [`@jest/globals` npm metadata](https://registry.npmjs.org/@jest/globals) — `30.5.2`; shipped TypeScript declarations at `./build/index.d.ts`.
- [`babel-jest`](https://registry.npmjs.org/babel-jest) — `30.5.2`; peers `@babel/core ^7.11.0 || ^8.0.0-0`. Babel 8 packages require `node ^22.18.0 || >=24.11.0`; Babel 7 lines are `@babel/core` `7.29.20`, `@babel/preset-env` `7.29.20`, and `@babel/preset-react` `7.29.17`.
- [`@vue/vue3-jest`](https://registry.npmjs.org/@vue/vue3-jest) — `29.2.6`; peers `jest 29.x`, `babel-jest 29.x`, `@babel/core 7.x`, `vue ^3.0.0-0`, `typescript >= 4.3`. It does not support Jest 30.
- [Vue Testing guide](https://vuejs.org/guide/scaling-up/testing.html) — Vitest is the recommended Vue test runner; recorded in the [`vue`](./vue.md) dossier. This dossier keeps Vue tests limited to the composable module.
- [React testing utilities](https://react.dev/reference/react/act) — `act` requires `globalThis.IS_REACT_ACT_ENVIRONMENT = true` under a non-Jest browser-like environment; the generated React tests keep using `react-dom/server` and do not need `act`.

Versions verified against the npm registry on 2026-12-17 and in throwaway generated-like projects on Node.js 26.15.0 and Bun 1.4.5:

| Package                  | Version checked | Notes                                                                                                                                                                    |
| ------------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `jest`                   | `30.5.2`        | Latest stable. Engines `node ^18.14.0 \|\| ^20.0.0 \|\| ^22.0.0 \|\| >=24.0.0`; satisfies the template's `engines.node >=20.17.0` on the 20 and 22+ lines.               |
| `@jest/globals`          | `30.5.2`        | Test API and types imported by generated tests; matches the `jest` range so a single Jest version is resolved.                                                           |
| `ts-jest`                | `29.4.15`       | TypeScript transformer for Jest 30 (`jest ^29 \|\| ^30` peer); requires `typescript >=4.3 <7`, satisfied by the TypeScript dossier's `~6.0.3`.                           |
| `jest-environment-jsdom` | `30.5.2`        | `jsdom` environment for React projects; optional peer `canvas` is not declared. Depends on `jsdom ^26.1.0`.                                                              |
| `babel-jest`             | `30.5.2`        | JavaScript React transformer; declares peer `@babel/core ^7.11.0 \|\| ^8.0.0-0`.                                                                                         |
| `@babel/core`            | `7.29.20`       | Babel **7** line (`latest-7`). Babel 8 (`8.1.8`) requires `node ^22.18.0 \|\| >=24.11.0`, above the generated package's Node 20.17 floor. Caret `^7.29.20` stays on 7.x. |
| `@babel/preset-env`      | `7.29.20`       | Babel 7 line; targets `node: 'current'`, leaving ESM modules intact under `babel-jest`'s ESM caller (verified).                                                          |
| `@babel/preset-react`    | `7.29.17`       | Babel 7 line; `runtime: 'automatic'` for React minimum 17/18/19 and `runtime: 'classic'` for minimum 16.8, following [`react`](./react.md).                              |
| `typescript` (reused)    | `~6.0.3`        | Declared by the [`typescript`](./typescript.md) feature only; Jest does not redeclare it. Satisfies `ts-jest`'s `<7` peer.                                               |
| `vue` / `react` (reused) | —               | Provided by the framework features; Jest adds no framework dependencies.                                                                                                 |
| `tsx` (suppressed)       | —               | Contributed by TypeScript/React/Vue for the base runners; suppressed when Jest is enabled because no base test command remains.                                          |

Version policy and constraints:

- **Node invocation:** the generated `test` script is `node --experimental-vm-modules node_modules/jest/bin/jest.js`, the officially documented ESM invocation. It avoids `NODE_OPTIONS=... jest`, which fails in Windows `cmd` scripts without `cross-env`, and avoids a shell-dependent `$(yarn bin jest)` expression. It requires Node.js even in Bun-generated projects; `bun node_modules/jest/bin/jest.js` was also observed to pass on Bun 1.4.5 but is not used because Jest does not officially support Bun.
- **ESM mode:** ESM support in Jest 30 is still experimental and prints an `ExperimentalWarning: VM Modules` on stderr; test runs still exit 0. `package.json#type: "module"` makes `.js` files ESM to Jest; `extensionsToTreatAsEsm` adds `.ts` (and `.tsx` with React); TypeScript relative imports ending in `.js` are mapped back through `moduleNameMapper`.
- **JSON output/config:** `jest.config.js` is ESM because the package has `"type": "module"`; verified on Node.js and Bun. No `babel.config.*` file is generated: `babel-jest` options are passed inline in `jest.config.js`.
- **Babel 7 pin:** JavaScript React projects must stay on Babel 7 while the generated package declares Node.js 20.17. Babel 8 would raise the effective floor to Node.js 22.18; revisit only if the base engine changes.
- **Vue SFCs:** `@vue/vue3-jest` latest (`29.2.6`) peers Jest 29 and is not compatible with Jest 30. Jest keeps testing the composable module only; Vue SFC tests remain deferred, and Vitest is the natural runner for them in a future test-framework dossier.

## Prompts

| Id                      | Type    | Message                                                                        | Options / default                                                                                                                                                               | Shown when                                                                                                      | `--yes` value | Flag                                                |
| ----------------------- | ------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------- |
| `jest.enabled`          | confirm | `Use Jest for tests?` (the word `Jest` is emphasized with the bold-cyan style) | default `false`                                                                                                                                                                 | interactive, without `--yes`, when neither `--jest` nor `--no-jest` is given and no other test runner is chosen | `false`       | `--jest` / `--no-jest`                              |
| `unit-testing.location` | select  | `Where should tests be placed?`                                                | `tests/` directory → `tests` (default); Beside source files → `colocated` (`src/foo.ts` → `src/foo.test.ts`; `.spec.*` also accepted); `src/__tests__/` directory → `src-tests` | interactive, without `--yes`, after the unit-testing runner selection for every runner member                   | `tests`       | `--test-location <tests \| colocated \| src-tests>` |

- **Prompt order:** after framework and linter prompts and before Git/Husky, followed immediately by the shared placement prompt, so the environment, transformer, and README requirement derive from resolved answers: `package name` → `typescript.enabled` → `react.enabled` → `react.minVersion` → `vue.enabled` → `eslint.enabled` → `eslint.preset` → `jest.enabled` → `unit-testing.location` → `git` → `husky.enabled` → `husky.hooks` → `description` → `keywords` → `author` → `package manager` → `install`. Wrap-up reconciles this order with the single-choice test-framework category and the shared placement prompt; a future Vitest feature would use the same slot and reject simultaneous selection.
- **Default false:** preserves the current default scaffold and `--yes` output. Jest is opt-in through the prompt or `--jest`.
- **Shared placement prompt:** `unit-testing.location` is declared once for the `unit-testing` category and shown for every runner member (Node test, Bun test, Vitest, Jest, and future runners), not duplicated per runner. Generated samples keep `.test.*` in all placements; both `.test.*` and `.spec.*` are valid everywhere. The prompt asks location only, not suffix. Default `tests` preserves existing output.
- **No other questions:** the test environment (`jsdom` when `react.enabled`, otherwise `node`), transformer (ts-jest when `typescript.enabled`; Babel 7 `babel-jest` for JavaScript React; none otherwise), scripts, and test file contents are derived; test file paths and relative imports derive from `unit-testing.location`. Asking anything else would create combinations the dossier does not test.
- **Flag rules:** no short alias. Passing both `--jest` and `--no-jest` is an error (`Conflicting options: --jest and --no-jest`), not last-one-wins. Both forms take no value. Combining `--jest` with a future mutually exclusive runner flag (for example `--vitest`) must fail as a feature conflict during wrap-up. `--test-location <tests|colocated|src-tests>` takes a value (also `--test-location=value`), rejects other values with `Invalid test location "<value>"`, applies to all runners, and skips the prompt.
- **Derived values:** `testEnvironment`, `jest.config.js` transform block, `jest-environment-jsdom`, Babel dependencies, and React JSX runtime follow `react.enabled`, `react.minVersion`, and `typescript.enabled`; `ts-jest` and the TypeScript test config follow `typescript.enabled`; `tsx` suppression and script replacement follow `jest.enabled`; test paths/imports follow `unit-testing.location`; scripts do not change with placement because Jest's default testMatch covers both suffixes in all placements.

## Package changes

### Dependencies

| Package                  | Range      | Field             | Reason                                                                                                                                                                                      | Condition                                              |
| ------------------------ | ---------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `jest`                   | `^30.5.2`  | `devDependencies` | Test runner CLI, ESM runtime, coverage, and watch support.                                                                                                                                  | `jest.enabled`                                         |
| `@jest/globals`          | `^30.5.2`  | `devDependencies` | Runtime imports and TypeScript declarations for `describe`/`expect`/`test` in generated tests; no ambient globals or `@types/jest`.                                                         | `jest.enabled`                                         |
| `ts-jest`                | `^29.4.15` | `devDependencies` | Transforms `.ts`/`.tsx` tests and source with `useESM: true`, reading the TypeScript setup's `tsconfig.json`. Peer `typescript >=4.3 <7` is satisfied by the TypeScript feature's `~6.0.3`. | `jest.enabled && typescript.enabled`                   |
| `jest-environment-jsdom` | `^30.5.2`  | `devDependencies` | Provides the `jsdom` test environment for React projects so component tests can use DOM APIs. Optional `canvas` peer is not declared.                                                       | `jest.enabled && react.enabled`                        |
| `babel-jest`             | `^30.5.2`  | `devDependencies` | Transforms `.jsx` tests and source for JavaScript-only React projects.                                                                                                                      | `jest.enabled && !typescript.enabled && react.enabled` |
| `@babel/core`            | `^7.29.20` | `devDependencies` | Required peer of `babel-jest`; pinned to Babel 7 because Babel 8 needs Node.js 22.18+, above the generated engine floor.                                                                    | `jest.enabled && !typescript.enabled && react.enabled` |
| `@babel/preset-env`      | `^7.29.20` | `devDependencies` | Babel 7 preset targeting the current Node.js runtime for Jest.                                                                                                                              | `jest.enabled && !typescript.enabled && react.enabled` |
| `@babel/preset-react`    | `^7.29.17` | `devDependencies` | Babel 7 JSX preset; `runtime: 'automatic'` for React minimum 17/18/19, `runtime: 'classic'` for minimum 16.8.                                                                               | `jest.enabled && !typescript.enabled && react.enabled` |

Not declared:

- `@types/jest`: generated tests import from `@jest/globals`, which ships its own declarations.
- `tsx`: the TypeScript, React, and Vue features contribute it only for the base Node.js test commands; enabling Jest suppresses that contribution.
- `@babel/preset-typescript`: TypeScript uses `ts-jest`, not Babel.
- `cross-env`: avoided by invoking `node` directly with `--experimental-vm-modules`.
- `@vue/vue3-jest`: incompatible with Jest 30 (`jest 29.x` peer); Vue SFC tests remain deferred.
- `typescript`: reused from the TypeScript feature with the same `~6.0.3` range; no duplicate declaration.

### package.json fields and scripts

| Field or script         | Value                                                                                         | Merge rule                                                                                                                                                                                                                                                                                              | Condition             |
| ----------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `scripts.test`          | `"node --experimental-vm-modules node_modules/jest/bin/jest.js"`                              | Replace the base/TypeScript/React/Vue test command. Jest owns the test-runner slot; error if another test-runner feature contributes a different runner (`Conflicting test runner: Jest and <feature>`; a raw script conflict reports `Conflicting package.json field "scripts.test"`).                 | `jest.enabled`        |
| `scripts.test:coverage` | `"node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage"`                   | Add key; conflict if another feature defines `test:coverage` with a different command (`Conflicting package.json field "scripts.test:coverage"`).                                                                                                                                                       | `jest.enabled`        |
| `devDependencies`       | Packages from the dependencies table                                                          | Merge keyed by package. Error if another feature declares the same package with a different range (`Conflicting dependency "<name>"`). Identical ranges collapse to one entry.                                                                                                                          | per package condition |
| `devDependencies.tsx`   | Suppressed from TypeScript/React/Vue contributions                                            | When `jest.enabled`, the test runner no longer invokes `tsx`, so the conditional `tsx` devDependency is not added and the base `node --import tsx --test` / `node --test` / `bun test` script is replaced. Error if another feature requires `tsx` for a non-test purpose with a different declaration. | `jest.enabled`        |
| `engines`               | Unchanged (`node >=20.17.0`, `bun >=1.1.0`)                                                   | This setup does not raise or lower the generated package's engine floor. Running Jest requires Node.js; see [Edge cases](#edge-cases).                                                                                                                                                                  | always                |
| Other fields            | Unchanged (`type`, `exports`, `files`, `main`, `module`, `types`, `build`, `lint`, `prepare`) | Untouched; `jest.config.js` carries Jest configuration instead of a `jest` key in `package.json`.                                                                                                                                                                                                       | always                |

The generated JSON must keep deterministic formatting and key order so snapshots and dry-run comparisons are stable.

## Files and templates

| Target                               | Source or content                                  | Variant condition                                                                              | Rendered                             | Notes                                                                                                                                                        |
| ------------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `jest.config.js`                     | ESM config template (four combinations below)      | `jest.enabled === true`                                                                        | Yes                                  | Environment derives from `react.enabled`; transform from `typescript.enabled` and `react.enabled`; JSX runtime from `react.minVersion`. No placement change. |
| Test file at `unit-testing.location` | Jest test templates (`.js`, `.jsx`, `.ts`, `.tsx`) | `jest.enabled === true`; one variant per location × framework/language/JSX-runtime combination | No                                   | Replaces the base `node:test`/`bun test` test content with the same sample behavior, using `@jest/globals` assertions.                                       |
| `README.md`                          | Contribution to requirements and scripts entries   | `jest.enabled === true`                                                                        | Yes, through the README contribution | Documents `test` / `test:coverage` and the Node.js requirement for Jest; never text-patched.                                                                 |

No `.gitignore`, Git hook, lint-staged, build config, or Babel config file is generated. Jest's default `coverageDirectory` is `coverage/`, already ignored by the base template.

### `jest.config.js`

One logical target with a closed set of rendered variants. Shared fields derive from resolved answers; user input is never interpolated.

#### Node.js environment variants (`react.enabled === false`, or Vue JavaScript/TypeScript)

Plain JavaScript (no framework, or Vue JavaScript):

```javascript
export default {
  testEnvironment: 'node',
};
```

TypeScript (no React, or Vue TypeScript):

```javascript
export default {
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true }],
  },
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
};
```

#### jsdom environment variants (`react.enabled === true`)

JavaScript React (`typescript.enabled === false`):

```javascript
export default {
  testEnvironment: 'jsdom',
  testEnvironmentOptions: {
    customExportConditions: ['node', 'node-addons'],
  },
  transform: {
    '^.+\\.jsx?$': [
      'babel-jest',
      {
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
      },
    ],
  },
};
```

- The `@babel/preset-react` `runtime` value is `'automatic'` for `react.minVersion` `17`, `18`, or `19`, and `'classic'` for `16.8`, following the [`react`](./react.md) dossier's minimum-version matrix. Classic `.jsx` files import `React` as required by that dossier.

TypeScript React (`typescript.enabled === true`):

```javascript
export default {
  testEnvironment: 'jsdom',
  testEnvironmentOptions: {
    customExportConditions: ['node', 'node-addons'],
  },
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { useESM: true }],
  },
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
};
```

- `customExportConditions` keeps jsdom DOM APIs while resolving `react-dom/server` through its Node build, avoiding the browser build's `MessageChannel` dependency in Jest's jsdom environment.

- `ts-jest` reads `tsconfig.json`; React sets `"jsx": "react-jsx"` or `"jsx": "react"` there, so the TSX variant needs no JSX options in `jest.config.js`.
- `moduleNameMapper` maps relative `.js` specifiers to extensionless modules for ESM TypeScript resolution; generated TS tests use extensionless imports (`../src/index`, `../src/greeting`), which Jest resolves directly (verified).
- The Babel transform uses Babel 7's inline options in `jest.config.js`; no `babel.config.*` file is written. `@babel/preset-env` target `node: 'current'` leaves ESM imports intact under Jest's ESM mode (verified).

### Test templates

All generated test files import `{ describe, expect, test }` from `@jest/globals` and use `expect(...)` assertions. The sample subject and renderer match the framework dossiers; only the assertion API and imports change.

**Placement variants:** generated sample filenames use `.test.*` in all three placements; `.spec.*` is equally valid and Jest's default `testMatch` (`**/__tests__/**/*.[jt]s?(x)` and `**/?(*.)+(spec|test).[jt]s?(x)`) discovers both anywhere in the project. `jest.config.js` and scripts do not change. Paths and relative imports change with `unit-testing.location`:

| Location    | Paths for generated samples (`.test.*`)                                                                                                         | Import specifiers                                                                                                |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `tests`     | `tests/index.test.{js,ts,jsx,tsx}` (default; Vue stays `tests/index.test.*`)                                                                    | `../src/index.js`, `../src/index`, `../src/index.jsx`/`../src/index`; Vue `../src/greeting.js`/`../src/greeting` |
| `colocated` | Vanilla/TS/React `src/index.test.{js,ts,jsx,tsx}` beside `src/index.*`; Vue composable-only `src/greeting.test.{js,ts}` beside `src/greeting.*` | `./index.js`, `./index`, `./index.jsx`/`./index`; Vue `./greeting.js`/`./greeting`                               |
| `src-tests` | `src/__tests__/index.test.{js,ts,jsx,tsx}` (Vue stays `src/__tests__/index.test.*`)                                                             | `../index.js`, `../index`, `../index.jsx`/`../index`; Vue `../greeting.js`/`../greeting`                         |

The examples below show the default `tests/` placement; substitute the path and relative import from the table for the other placements.

Vanilla JavaScript (`tests/index.test.js`):

```javascript
import { describe, expect, test } from '@jest/globals';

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

Vanilla TypeScript (`tests/index.test.ts`): same test, importing `sayHi` from `'../src/index'` (extensionless, matching the TypeScript dossier; `./index` colocated, `../index` in `src/__tests__/`).

React automatic runtime (`tests/index.test.jsx`, minimum `17`/`18`/`19`; `tests/index.test.tsx` equivalent):

```jsx
// @jsxRuntime automatic
import { describe, expect, test } from '@jest/globals';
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

- Classic runtime (`react.minVersion` `16.8`) mirrors the React dossier: no `// @jsxRuntime automatic` pragma, `import React from 'react';` added so `React.createElement` is in scope, and the TSX harness uses `React.ReactElement`. The Babel preset uses `runtime: 'classic'`; ts-jest reads `"jsx": "react"` from `tsconfig.json`.
- React test imports follow placement: `../src/index.jsx`/`../src/index` in `tests/`, `./index.jsx`/`./index` colocated, and `../index.jsx`/`../index` in `src/__tests__/`.
- The React sample keeps `ReactDOMServer.renderToStaticMarkup` so one test template works across React 16.8–19 even though the environment is `jsdom`; users can add DOM tests using `jest-environment-jsdom` (for React 19 DOM tests, set `globalThis.IS_REACT_ACT_ENVIRONMENT = true` when using `act`).

Vue JavaScript / TypeScript (`tests/index.test.js` / `.ts`): same `useGreeting` sample as the Vue dossier, importing `'../src/greeting.js'` / `'../src/greeting'` (default `tests/`; `./greeting.js`/`./greeting` in a colocated `src/greeting.test.*`; `../greeting.js`/`../greeting` in `src/__tests__/`), with `describe`/`test` and `expect(useGreeting().value).toBe('Hello, World!')`. Tests stay on the composable module; they do not import `src/index.*` or `.vue` files.

### Exactly one winner

- `jest.config.js` is rendered from one closed combination: environment (`node` | `jsdom` from `react.enabled`) × transformer (`none` | `ts-jest` | `babel-jest` from `typescript.enabled` / `react.enabled`) × JSX runtime (`automatic` | `classic` from `react.minVersion`). Zero or multiple matching variants is a configuration error.
- The logical test-file target has a path derived from `unit-testing.location` (`tests/index.test.*`, colocated `src/index.test.*`/`src/greeting.test.*`, or `src/__tests__/index.test.*`) and runner variants: the base `node:test` variants when `jest.enabled === false`, and the Jest variants when `jest.enabled === true`, crossed with the language/framework variants owned by the TypeScript, React, and Vue dossiers. Exactly one file wins per generated project; zero or multiple winners is an error, and the tree never contains two sibling test files for one target.
- Test file composition must not text-patch framework templates: Jest owns the test API/import layer and assertion style, while the framework feature supplies the sample subject and renderer. The contract can implement this as explicit Jest template variants per location × framework/language/JSX-runtime combination or as structured test-template parts; whichever shape wrap-up chooses must keep one winner per target.
- `README.md` script entries merge through the structured scripts contribution; duplicate keys fail with a conflict error.

## Shared-document contributions

- **package.json:** Jest replaces `scripts.test`, adds `scripts.test:coverage`, and contributes keyed `devDependencies`. It also contributes a **suppression/replacement** rule: when `jest.enabled`, the base test script and the TypeScript/React/Vue `test` command overrides are not rendered, and their conditional `tsx` dependency is omitted. Conflicts fail with an error naming the field, package, or runner and both values, for example `Conflicting package.json field "scripts.test"`, `Conflicting package.json field "scripts.test:coverage"`, `Conflicting dependency "jest"`, or `Conflicting test runner: Jest and <feature>`.
- **.gitignore:** No contribution. The base already ignores `coverage/`, Jest's default `coverageDirectory`, and `node_modules/`.
- **Git hooks:** No contribution. Husky's optional pre-push quality hook consumes the existing `test` script through the package manager, so it automatically runs the Jest script when both features are enabled; Jest adds no `prepare` or `.husky/*` content.
- **lint-staged:** No contribution from this feature. A future lint-staged dossier may run tests on staged files via the `test` script; Jest adds no staged-file command.
- **Build config:** No contribution. `jest.config.js` is independent of Rollup (and Vite for Vue). Tests import source modules, not build output.
- **Test setup:** Jest owns the test-runner slot for `scripts.test`, `tsx` suppression, `jest.config.js`, and the test API/template variants at the path resolved from `unit-testing.location`. It composes with the framework sample templates (React renderer, Vue composable) without changing what those tests assert; Jest's default testMatch covers `.test.*` and `.spec.*` in all placements, so `jest.config.js` and scripts need no location change. Error if another feature replaces the test runner, writes `jest.config.js`, defines a conflicting test file target/variant, or requires the base test command alongside Jest.
- **README:** Contribute structured entries to the Requirements and Scripts sections: a note that Node.js is required to run the Jest scripts (including in Bun-generated projects), `test` (`# run the tests with Jest`), and `test:coverage` (`# run tests with coverage`), using the base README's package-manager invocation style (`{{packageManager}} run test`, `{{packageManager}} run test:coverage`). The base README template currently interpolates a single `{{testCommand}}` line; it must expose the scripts list as a structured contribution so Jest can replace the test entry and add coverage without text patching. Duplicate script keys fail naming the key.

## Relations and ordering

- **Requires:** the core package scaffold and shared-document merge support for `package.json` scripts/devDependencies, test-runner replacement/suppression, test file variants, and README scripts/requirements.
- **Implications:** enabling Jest replaces the base `node:test`/`bun test` commands and suppresses the conditional `tsx` dependency. `--help`/next-step output should show `test` and `test:coverage` for Jest projects (deferred to wrap-up).
- **Conflicts:** `--jest` with `--no-jest`; any future test-runner feature such as `vitest` (single-choice unit-testing category; both replace the base runner and cannot layer); another feature writing `jest.config.js` or a conflicting test-file target path for the same project; conflicting `scripts.test`/`test:coverage`/dependency ranges.
- **TypeScript interaction:** reads `typescript.enabled`. Adds `ts-jest` only when TypeScript is enabled and reuses the TypeScript feature's `typescript ~6.0.3` (satisfies `ts-jest`'s `<7` peer). Suppresses `tsx` and replaces the Node test command (`node --import tsx --test ...`). `tsconfig.json` is unchanged and includes `src/` and `tests/`, so tests in all placements are type-checked; `ts-jest` reads it, including `"jsx"` for React. TypeScript's `type-check` (`tsc --noEmit` or `vue-tsc --noEmit` for Vue) stays independent from Jest.
- **ESLint interaction:** reads nothing; no ESLint preset change is required. Generated tests import from `@jest/globals`, so no Jest globals are introduced into `eslint.config.mjs`. ESLint's dossier notes that Jest/Vitest presets are not offered; wrap-up can decide whether `eslint-config-any` later needs a test-file layer, but the generated tests avoid ambient globals.
- **React interaction:** reads `react.enabled` and `react.minVersion`. Uses `testEnvironment: 'jsdom'` and adds `jest-environment-jsdom` when React is enabled; JavaScript React uses `babel-jest` with Babel 7 (`preset-react` runtime automatic/classic per minimum) and TypeScript React uses `ts-jest` with the React `tsconfig.json` `jsx` option. React's `tsx` test loader contribution is suppressed; React's `build`, `react`/`react-dom`/`@types/*` contributions are unchanged. Jest test templates mirror React's automatic/classic frame and use `ReactDOMServer` across all minimum versions.
- **Vue interaction:** Vue's test files adapt to Jest's `@jest/globals` API and keep importing the composable only (location-relative `greeting.*`). Jest does not add `@vue/vue3-jest` (Jest 29 peer only) or SFC tests; Vue's `tsx` contribution is suppressed when Jest is enabled (ts-jest handles TS). Vue's Vite build and `vue-tsc` type-check are unaffected. A future Vitest feature should own SFC testing.
- **Husky interaction:** Husky's `quality` pre-push hook runs `{{packageManager}} run test`, which now invokes Jest; no extra Husky contribution or change to hook ordering is needed. Jest does not require Husky or Git.
- **Prompt order:** `jest.enabled` runs after `typescript.enabled`, framework prompts (`react.enabled`/`react.minVersion`/`vue.enabled`), and `eslint.enabled`/`eslint.preset`, and before Git/Husky prompts, followed immediately by the shared `unit-testing.location` prompt; see [Prompts](#prompts). Wrap-up reconciles this with the single-choice test-framework category, the shared placement prompt, and the other dossiers' ordering notes.
- **Derived values:** config environment/transform/JSX runtime, dependency set, `tsx` suppression, and test template variants follow `typescript.enabled`, `react.enabled`, `react.minVersion`, `vue.enabled`, and `unit-testing.location`; scripts and README entries follow `jest.enabled`.

## Commands and post-install

- No scaffold-time command is added. The command sequence stays `git init` (when enabled) followed by `<manager> install` (when enabled). Jest does not run during generation and does not auto-fix files.
- No `prepare` script or hook is added by Jest.
- Generated scripts:
  - `test`: `node --experimental-vm-modules node_modules/jest/bin/jest.js` (runs once; watch mode is available by passing `--watch`).
  - `test:coverage`: `node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage` (writes to `coverage/`).
- Next-step output should show `<manager> run test` and `<manager> run test:coverage` when Jest is enabled. This is a CLI output change deferred to wrap-up.
- If install is declined, files are still written; `test` and `test:coverage` fail with Node's missing-module error (`Cannot find module .../jest/bin/jest.js`) until dependencies are installed. The generated README documents the install command.
- If Git is declined or unavailable, nothing changes: Jest adds no hooks, prepare step, or ignore entries.
- Dry-run lists `jest.config.js`, the selected test file at its resolved `unit-testing.location` path, and the normal commands (`git init`, `<manager> install`); it must not spawn `jest` or `node` and must not create `coverage/`.

## Edge cases

- **`--yes`, explicit flags, and non-TTY:** `--yes` alone leaves Jest disabled and preserves current output, with the shared placement default `tests` when a test runner is active. `--jest --yes` enables Jest with the derived defaults: `node` environment for plain/TS/Vue, `jsdom` for React; `ts-jest` for TypeScript; `babel-jest` (automatic runtime for React 19 default) for JavaScript React; `tests/` placement. `--no-jest` forces disabled and conflicts with `--jest` (`Conflicting options: --jest and --no-jest`). A non-TTY run without `--yes` still fails with the existing actionable message; a non-TTY run with `--yes --jest` works with no prompts. Future `--vitest --jest` combinations fail as a feature conflict during wrap-up. `--test-location` overrides the placement default and skips the placement prompt; invalid values fail with `Invalid test location "<value>"`.
- **Test placement prompt, flags, and naming:** the shared `unit-testing.location` follow-up is shown for Jest after runner selection and for every other test runner. `tests` (default) keeps `tests/index.test.*`; `colocated` places tests beside the resource (`src/index.test.*` for vanilla/TS/React, composable-only Vue `src/greeting.test.*`) importing `./...`; `src-tests` places `src/__tests__/index.test.*` importing `../...`. Generated samples always use `.test.*`; `.spec.*` is accepted in every placement. Jest's default testMatch discovers both suffixes anywhere in the project and treats all files under `__tests__` as tests; `jest.config.js` and scripts are unchanged by placement. `--test-location` may be combined with `--jest`/`--no-jest`; location never changes dependencies or scripts.
- **Dependencies not installed:** generated `jest.config.js`, tests, and scripts are valid; running tests fails until install runs. Jest, `@jest/globals`, and the conditional transformers/files are declared explicitly so package managers with strict peer resolution resolve them deterministically (no reliance on peer auto-install).
- **Git declined or unavailable:** no effect; no hooks, no prepare script, no extra ignore entries. Husky's pre-push hook is the only consumer of `test`, and only when both features are enabled.
- **Node.js requirement and Bun package manager:** the generated test script invokes `node` for every package manager, including Bun, because Jest's ESM mode is documented for Node.js. Bun-generated projects therefore need Node.js installed to run tests; the README records this, and `bun install` remains sufficient for dependency installation. The package runtime remains dual-runtime; only the test runner requires Node.
- **Module system and package manager differences:** the generated package is ESM (`"type": "module"`). Jest reads `type: "module"` and runs in ESM mode with `--experimental-vm-modules`, printing an experimental warning on stderr (exit code stays 0). `.ts`/`.tsx` need `extensionsToTreatAsEsm`; relative `.js` specifiers in TS are mapped with `moduleNameMapper`. `jest.config.js` is ESM and works on Node.js and Bun. npm, pnpm, and Bun create `node_modules/jest` for the direct dependency; pnpm's strict layout still links direct dependencies. Yarn Berry Plug'n'Play has no `node_modules`; users on PnP should use `yarn node --experimental-vm-modules $(yarn bin jest)` (or `yarn exec`), as documented by Jest's ESM guide—this setup targets classic `node_modules` layouts.
- **Engine lines:** Jest 30 declares `node ^18.14.0 || ^20.0.0 || ^22.0.0 || >=24.0.0`. The template's `engines.node >=20.17.0` satisfies 20.17+ and 22/24+, but includes odd Node 21/23 lines outside Jest's declared range (engine warnings may appear; Node 21/23 are not LTS). This feature leaves `engines` unchanged; wrap-up decides whether to tighten the base engine floor. Jest is not declared for Bun; the Bun runtime requirement remains the package's engine floor.
- **Babel version drift:** Babel 8 packages require Node.js 22.18+ and are compatible with `babel-jest` 30 (`^8.0.0-0` peer), but the generated package declares Node.js 20.17. Ranges `^7.29.x` stay on Babel 7; revisit only if the base engine floor is raised. `@babel/preset-typescript` is not needed because TypeScript uses `ts-jest`.
- **React runtime details:** generated React tests keep `renderToStaticMarkup`, so they need no DOM even under `jsdom` and work on React 16.14 through 19.3.1 (the default `ReactDOMServer` import is required for React 16). With React minimum 16.8, Babel uses classic JSX and generated `.jsx`/`.tsx` import `React`; ts-jest reads `"jsx": "react"`. Users adding React 19 DOM tests with `act` should set `globalThis.IS_REACT_ACT_ENVIRONMENT = true` in the test or setup file.
- **Vue SFC limitation:** `@vue/vue3-jest` 29.2.6 declares `jest 29.x` and `@babel/core 7.x`; no Jest-30-compatible release is published. Generated Vue tests under Jest test `useGreeting` only, same as the current base runner. SFC tests require a future test-framework dossier (Vitest with `@vitejs/plugin-vue`); Jest should not attempt to transform `.vue` files. Vue+Vitest colocated projects split into `src/greeting.test.*` and `src/SayHi.test.*`; Jest's Vue runner owns only the composable `src/greeting.test.*` variant.
- **ESLint and lint of generated files:** tests import `describe`/`expect`/`test` from `@jest/globals`, so no globals environment is needed and the ESLint dossier's current presets remain valid. `jest.config.js` and test files should lint cleanly under `eslint-config-any` in all placements; the exact import ordering and formatting of generated templates are finalized by wrap-up against the shared ESLint config.
- **Test placement and existing configs:** `tsconfig.json` includes both `src/` and `tests/`, so colocated and `src/__tests__/` tests are type-checked without changing the config; `jest.config.js` needs no location change because default `testMatch` covers `.test.*` and `.spec.*` anywhere and `__tests__` directories. Rollup/Vite build entries follow `src/index.*` only, so colocated test files are not bundled or published (`files: ["dist"]`); wrap-up must verify declaration bundling (`rollup-plugin-dts`/`unplugin-dts`) still excludes test files when colocated under `src/`. No `.gitignore`, README, or package-manager configuration changes for placement.
- **Conflicting or missing features:** a future Vitest/test-runner feature conflicts as a single-choice category. Jest composes with TypeScript, ESLint, React, Vue (composable tests), and Husky without requiring them. A feature that writes `jest.config.js`, defines `scripts.test:coverage`, supplies a conflicting test-file target path, or supplies a conflicting `tsx` requirement fails with the documented conflict errors instead of silently overwriting.

## Acceptance criteria

- **Minimal generated project:** `create-js-pkg demo --jest --yes --no-install --no-git` creates `jest.config.js` with `export default { testEnvironment: 'node' };`, replaces `tests/index.test.js` with the `@jest/globals` vanilla test at the default `tests/` placement, sets `scripts.test` to `node --experimental-vm-modules node_modules/jest/bin/jest.js` and `scripts.test:coverage` to the same command plus `--coverage`, declares `jest ^30.5.2` and `@jest/globals ^30.5.2` (no `ts-jest`, Babel, `jest-environment-jsdom`, or `tsx`), and updates `README.md` with the Jest scripts and Node.js requirement. No other files are added.
- **Default stays unchanged:** `create-js-pkg demo --yes --no-install --no-git` and `create-js-pkg demo --no-jest --yes --no-install --no-git` produce exactly the current vanilla JavaScript tree, scripts, and `package.json` with the base `node:test` test and runtime-dependent test command.
- **Config variants:** `--typescript --jest` renders the `node` + `ts-jest` config with `extensionsToTreatAsEsm: ['.ts']`; `--react --jest` renders `testEnvironment: 'jsdom'`, `babel-jest` with `runtime: 'automatic'`, and adds `jest-environment-jsdom` plus Babel 7 deps; `--react --react-min-version 16.8 --jest` renders `runtime: 'classic'`; `--typescript --react --jest` renders `jsdom` + `ts-jest` with `extensionsToTreatAsEsm: ['.ts', '.tsx']` and no Babel deps; `--vue --jest` and `--typescript --vue --jest` render the node config with Vue composable Jest tests and no Vue transformer dependency. Configs and scripts do not change with placement.
- **Test placement variants:** `--test-location tests`/`--yes` keeps `tests/index.test.*`; `--test-location colocated` writes beside the resource (`src/index.test.*` importing `./index.*`/`./index` for vanilla/TS/React, Vue composable-only `src/greeting.test.*` importing `./greeting.*`/`./greeting`); `--test-location src-tests` writes `src/__tests__/index.test.*` importing `../index.*`/`../index` (Vue `../greeting.*`/`../greeting`). Both `.test.*` and `.spec.*` are accepted in all placements and discovered by Jest defaults; `jest.config.js` and scripts are unchanged; invalid values fail. Default `--yes` without the flag uses `tests`.
- **Generated project works:** after install on Node.js 20/22/24+ (verified on Node.js 26.15.0), `npm run test` and `npm run test:coverage` pass for JavaScript, TypeScript, React (automatic and classic, JS and TS), and Vue composable samples across `tests/`, colocated, and `src/__tests__/` placements; coverage writes `coverage/lcov.info` and is ignored by Git. With TypeScript, `type-check` still passes alongside Jest in all placements; with React, tests run under `jsdom`; with ESLint, `lint` exits 0; colocated tests stay out of build output/dist. `tsx` is absent from `package.json` when Jest is enabled.
- **Combined with related features:** shared-document merges preserve other features' scripts, dependencies, README entries, tsconfig, build config, and hooks. The base/TypeScript/React/Vue test commands and `tsx` dependency are suppressed when Jest is enabled; `scripts.test` and `scripts.test:coverage` conflicts, duplicate test-runner selection, conflicting test-file target paths, and conflicting dependency ranges throw the documented errors. With Husky + `quality`, the generated pre-push hook runs the Jest `test` script. With ESLint, no Jest globals or ESLint config changes are required.
- **Dry-run output:** `--dry-run --jest` lists `jest.config.js`, the Jest test file at its resolved placement path, and the existing files, with the normal commands (`git init`, `<manager> install`), writes nothing, and spawns nothing. `--jest --yes --no-install --no-git` produces a plan with no commands.
- **Automated tests:** unit tests cover `jest.enabled` default false, `--jest`, `--no-jest`, conflicting flags, `--yes` variants, non-TTY behavior, the shared `unit-testing.location` prompt (`tests` default, `colocated`, `src-tests`, `--test-location`, invalid values), path/import variants for all placements, acceptance of both `.test.*` and `.spec.*`, all `jest.config.js` variants (node/jsdom × ts-jest/babel-jest/none × automatic/classic), all Jest test template variants for base/TypeScript/React/Vue and both JSX runtimes, package.json script/dependency contributions, `tsx` suppression, conditional dependencies, README contributions, variant-winner errors, and test-runner conflict errors. Shared-merge tests cover success and every conflict message. Integration tests generate plain JS/TS, React JS/TS (automatic and 16.8 classic), and Vue JS/TS projects with Jest across all placements, assert file trees/contents and deterministic JSON, and run tests (and coverage) on Node.js; verify build/declaration exclusion of colocated tests; Bun package-manager generation is checked for install and script resolution.

## Open questions

None remaining after the design session:

- Transform strategy: `ts-jest` for TypeScript (including TSX), Babel 7 `babel-jest` only for JavaScript React; plain JavaScript needs no transform.
- Test scripts: universal Node ESM invocation `node --experimental-vm-modules node_modules/jest/bin/jest.js`, plus `test:coverage`; no watch script.
- Environment: `node` by default, `jsdom` (with `jest-environment-jsdom`) when React is enabled.
- Test API: `@jest/globals` imports, no `@types/jest`.
- Vue SFC support is explicitly out of scope while `@vue/vue3-jest` lacks Jest 30 support.
- Test placement: shared follow-up prompt `unit-testing.location` for every test runner with `tests/` default, beside source (`colocated`), and `src/__tests__/` (`src-tests`); flag `--test-location`; generated samples use `.test.*` and both `.test.*`/`.spec.*` are accepted in every placement; Jest discovers both by default so config and scripts stay unchanged.

## Wrap-up handoff

- **Shared wiring or registry edits deferred to wrap-up:**
  - Add the Jest feature descriptor, `jest.config.js` variants, Jest test templates, and mirrored tests at the contract-defined paths; this session adds only this dossier.
  - Register `--jest` / `--no-jest` and the shared `--test-location <tests|colocated|src-tests>` in `src/args.ts` and `HELP_TEXT`, including conflicting-flags, invalid-location, and future test-runner category conflict errors; update `README.md` options and examples.
  - Implement the shared `unit-testing.location` follow-up prompt once for the `unit-testing` category (shown after runner selection for every member; default `tests`; `--yes`/non-TTY `tests`), and make test template paths/imports derive from it. Update prompt ordering, config, and authored specs.
  - Insert the `jest.enabled` prompt after framework and ESLint prompts and before Git/Husky; update `src/scaffold/prompts.ts`, `src/scaffold/config.ts`, and authored specs. Model the unit-testing category as single-choice so a future Vitest prompt/flag conflicts with Jest and replaces the base runner.
  - Add shared-document support for replacing `scripts.test` via a test-runner slot, adding `scripts.test:coverage`, suppressing the base/TypeScript/React/Vue test commands and conditional `tsx` dependency when Jest is enabled, and composing Jest test API templates with framework sample templates for one winner per test target.
  - Change the base README template's `{{testCommand}}` line and Scripts section into structured script entries so Jest can replace the test entry, add `test:coverage`, and add the Node.js-required note; preserve current output when Jest is disabled.
  - Include `test:coverage` in next-step output when Jest is enabled; update dry-run output to list `jest.config.js` and Jest test files without spawning `node`/`jest`.
  - Update `.agents/context/architecture.md`, `docs/architecture.md`, `docs/specs/`, and README once implemented; keep this dossier linked from the tooling docs and mark it `implemented` after acceptance criteria pass.
- **Cross-tool reconciliation needed:**
  - TypeScript: suppress `tsx` when Jest is enabled; reuse `typescript ~6.0.3`; ensure the test-runner replacement resolves with TypeScript's `scripts.test` override. Add `ts-jest` to the shared dependency merge.
  - React: derive `jsdom` + `jest-environment-jsdom`, `babel-jest` Babel 7 with automatic/classic runtime from `react.minVersion`, or `ts-jest` for TSX; suppress React's `tsx`; compose React test templates with Jest assertions while preserving `renderToStaticMarkup` and `ReactDOMServer` default import; keep React's build config untouched.
  - Vue: keep Vue composable tests under Jest; document that SFC tests are unavailable until a Vue-aware runner (Vitest) is added; suppress Vue's `tsx` test loader. Vue's Vite build and `vue-tsc` remain unchanged. Coordinate placement: Jest's composable test uses `src/greeting.test.*` when colocated; Vue+Vitest colocated splits into `src/greeting.test.*` and `src/SayHi.test.*`.
  - Test placement across dossiers: implement the shared `unit-testing.location` prompt, `--test-location` flag, path/import variants, and `.test`/`.spec` acceptance consistently in [`bun-test`](./bun-test.md), [`node-test`](./node-test.md), [`vitest`](./vitest.md), Jest, and framework test templates; verify colocated tests stay out of Rollup/Vite builds and declaration bundles.
  - ESLint: confirm generated `jest.config.js` and test files lint cleanly with `eslint-config-any`; no Jest globals are needed because tests import `@jest/globals`. Decide during wrap-up whether a future `jest`/`vitest` ESLint layer is worth adding (ESLint dossier deferred it).
  - Husky: confirm the `quality` pre-push hook picks up the Jest `test` script; no hook changes needed.
  - Future test frameworks (Vitest): both are single-choice unit-testing features that replace the base runner; reconcile category selection, prompt order (same slot after framework/ESLint, followed by the shared placement prompt), and conflict messages. Vitest can reuse Vite for Vue SFC tests; Jest cannot. Align Vue+Vitest colocated split (`src/greeting.test.*` + `src/SayHi.test.*`) with Jest's composable-only `src/greeting.test.*`.
  - Base engines: if wrap-up raises `engines.node` to 22.18+, Babel 8 becomes an option and `@types/node`/`tsx` decisions from the TypeScript dossier can be revisited; until then keep Babel 7 and the Node test invocation.
- **Blockers:**
  - No accepted composable-feature contract exists yet: specs [0001](../specs/0001-scaffolding-mvp.md) and [0002](../specs/0002-guided-prompts.md) and ADRs [0001](../adr/0001-scaffolding-architecture.md)–[0003](../adr/0003-guided-prompts-and-git-identity.md) describe one fixed `vanilla-js` template. Implementation must wait for that contract and stays `designed` until then.
- **Suggested atomic commits:**
  1. `docs(tooling): design Jest tool setup`
  2. `feat(tools): add Jest feature descriptor, config variants, and test templates` (with rendering tests)
  3. `feat(cli): add Jest flags and enable prompt` (with args, prompt, non-TTY tests)
  4. `feat(scaffold): merge Jest scripts, dependencies, test-runner slot, and README contributions` (with merge/suppression and generated-output integration tests)
  5. `docs: document the Jest setup` (README, architecture map, spec updates, dossier status)
