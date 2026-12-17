# React setup

- **Slug:** `react`
- **Status:** `designed`
- **Kind:** framework
- **Requires:** none (composes with the base package scaffold and optionally [`typescript`](./typescript.md) and [`eslint`](./eslint.md))
- **Conflicts with:** `vue`, `vue2`, and any other feature that owns the source/usage-slot extension point or the JSX transform
- **Last verified:** 2026-12-16

## Purpose

Selecting this setup turns the generated package into a React library package that can export JSX components and hooks:

- Source and test variants become `src/index.jsx` / `tests/index.test.jsx` (JavaScript) or `src/index.tsx` / `tests/index.test.tsx` (TypeScript), replacing the vanilla/TypeScript `.js`/`.ts` variants.
- The sample exports a `useGreeting` hook and a `SayHi` JSX component that uses it, replacing the vanilla `sayHi` function.
- A second prompt selects the minimum supported React version: `19` (default), `18`, `17`, or `16.8`. The choice drives the peer range, dev/type dependency ranges, and the JSX runtime (automatic for 17+, classic for 16.8).
- `package.json` declares `react` as a peer dependency, adds React dev dependencies matching the minimum major for local build and tests, and adapts the test command and build config to JSX.
- The Rollup build uses esbuild's automatic JSX runtime (`jsx: 'automatic'`) for minimum 17/18/19, or the classic transform (`jsx: 'transform'`) for minimum 16.8. It externalizes `react` (and the automatic runtime subpaths when used) and keeps the existing `dist/index.js` (and `dist/index.d.ts` with TypeScript) outputs.
- Tests render components with `react-dom/server`'s `renderToStaticMarkup` through `node:test` on Node.js (via `tsx`) and `bun test` on Bun, with no DOM or browser dependency.
- With TypeScript, `tsconfig.json` gains `"jsx": "react-jsx"` (minimum 17+) or `"jsx": "react"` (minimum 16.8), and the project gains `@types/react` and `@types/react-dom` matching the minimum major.
- With ESLint, the ESLint setup derives the `react` preset automatically.

When this setup is not selected, the generated project is byte-for-byte identical to the output without it.

Out of scope: React Native, React Server Components, the React Compiler, Next.js/Vite/Remix app scaffolding, CSS/styling solutions, `react-dom` as a package dependency, `react-test-renderer` (deprecated in React 19), jsdom/browser test environments, React 15 and React 16.0–16.7 (the sample uses hooks, introduced in 16.8), and browser-specific build outputs (UMD/IIFE). The generated library stays ESM-only and externalizes React for the consumer's bundler.

No runtime modules are added in this session because the composable-feature contract does not exist yet. This dossier is the implementation handoff for that contract.

## References

Official documentation and package metadata checked on 2026-12-16:

- [React documentation](https://react.dev/) and the [React 19 release notes](https://react.dev/blog/2024/12/05/react-19) — React 19 is the current major, automatic JSX runtime (`react/jsx-runtime`) is standard, and `react-test-renderer` is deprecated.
- [Introducing Hooks (React 16.8)](https://legacy.reactjs.org/blog/2019/02/06/react-v16.8.0.html) — hooks (`useState`, `useMemo`, ...) are available from React 16.8.0; earlier 16.x releases cannot run the sample hook. This is why the prompt option is `16.8`, not bare `16`.
- [Introducing the New JSX Transform (React 17)](https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html) — `react/jsx-runtime` and automatic JSX were introduced in React 17; React 16 has no automatic runtime and needs the classic `React.createElement` transform with `React` in scope.
- [React 18 release notes](https://react.dev/blog/2022/03/29/react-v18) — current concurrent-rendering major.
- [Using the automatic JSX runtime](https://react.dev/reference/react-dom/server) — `react/jsx-runtime` is the automatic runtime; `react/jsx-dev-runtime` is used in development transforms.
- [`renderToStaticMarkup`](https://react.dev/reference/react-dom/server/renderToStaticMarkup) — server renderer used in tests without a DOM.
- [`esbuild` JSX documentation](https://esbuild.github.io/content-types/#jsx) — `jsx: 'automatic'` emits imports from `react/jsx-runtime`; `jsx: 'transform'` emits `React.createElement`; `@jsxRuntime automatic` pragma is honored in JSX files.
- [`rollup-plugin-esbuild`](https://github.com/egoist/rollup-plugin-esbuild#readme) — forwards esbuild transform options (including `jsx`) and handles `.jsx`/`.tsx` loaders; engines `node >=14.18`.
- [`tsx`](https://tsx.is/) — Node.js loader for TypeScript and JSX; reads `tsconfig.json` `jsx` for `.tsx`. `.jsx` uses the classic transform by default, unless the file carries a `@jsxRuntime` pragma or the tsconfig enables `allowJs`.
- [`rollup-plugin-dts`](https://github.com/Swatinem/rollup-plugin-dts#readme) — bundles `.tsx` declarations using the project's `tsconfig.json`.
- [ESLint config `eslint-config-any`](https://github.com/LacusSolutions/eslint-config-any) — the `react` preset bundles `@eslint-react/*`, `eslint-plugin-jsx-a11y-x`, and React JSX rules; see [`eslint`](./eslint.md).

Versions verified against the npm registry on 2026-12-16 and in throwaway generated-like projects on Node.js 26.15.0 and Bun 1.4.5 (runtime verified with React `16.14.0` classic and React `19.3.1` automatic; all majors' metadata and type packages checked):

| Package / React line    | Version checked                            | Notes                                                                                                                                                                                                    |
| ----------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `react` (19)            | `19.3.1`                                   | Latest stable. Exports `./jsx-runtime` and `./jsx-dev-runtime`; automatic runtime. Dev range `^19.0.0` resolves this version.                                                                            |
| `react` (18)            | `18.3.1`                                   | Latest 18.x; automatic runtime. Dev range `^18.0.0` resolves this version.                                                                                                                               |
| `react` (17)            | `17.0.2`                                   | Latest 17.x; first major with `react/jsx-runtime` / automatic runtime. Dev range `^17.0.0` resolves this version.                                                                                        |
| `react` (16)            | `16.14.0`                                  | Latest 16.x; no automatic runtime. Dev range `^16.8.0` resolves `16.14.0`. Hooks are available from `16.8.0`.                                                                                            |
| `react-dom` (per line)  | `19.3.1`, `18.3.1`, `17.0.2`, `16.14.0`    | Same major line as the selected minimum; used only for `react-dom/server` in tests. `react-dom` 19 peers `react ^19.3.1`, satisfied by the dev `react` line's latest patch.                              |
| `@types/react`          | `19.3.4`, `18.3.33`, `17.0.95`, `16.14.72` | Latest type package on each major line; selected with the minimum version for TypeScript projects.                                                                                                       |
| `@types/react-dom`      | `19.3.0`, `18.3.7`, `17.0.26`, `16.9.25`   | Latest type package on each major line; selected with the minimum version (`@types/react-dom` 19 peers `@types/react ^19.3.0`).                                                                          |
| `rollup-plugin-esbuild` | `6.2.1`                                    | Already introduced by the TypeScript dossier; reused for JSX in TypeScript-disabled projects with `jsx: 'automatic'` or `jsx: 'transform'`. Peers `rollup` and `esbuild >=0.18`.                         |
| `esbuild`               | `0.28.2`                                   | Required peer of `rollup-plugin-esbuild`; supports both `jsx: 'automatic'` and `jsx: 'transform'`.                                                                                                       |
| `tsx`                   | `4.23.16`                                  | Node.js test loader for JSX/TSX combinations; already used by the TypeScript dossier. Engines `node >=18`.                                                                                               |
| `typescript`            | `~6.0.3`                                   | Reused unchanged from the TypeScript dossier when both are enabled. `tsc --noEmit`, `rollup-plugin-esbuild`, and `rollup-plugin-dts` handled `.tsx` with both `"jsx": "react-jsx"` and `"jsx": "react"`. |
| `rollup`                | `4.71.1`                                   | Resolved by the base template's `^4.70.0`.                                                                                                                                                               |

Minimum-version matrix:

| Prompt option (`react.minVersion`) | Peer `react` range                               | Dev `react` / `react-dom` | `@types/react` / `@types/react-dom` | JSX runtime | `tsconfig.json` `jsx` | esbuild `jsx` | Rollup `external`                                     |
| ---------------------------------- | ------------------------------------------------ | ------------------------- | ----------------------------------- | ----------- | --------------------- | ------------- | ----------------------------------------------------- |
| `19` (default)                     | `^19.0.0`                                        | `^19.0.0` / `^19.0.0`     | `^19.3.4` / `^19.3.0`               | automatic   | `"react-jsx"`         | `'automatic'` | `react`, `react/jsx-runtime`, `react/jsx-dev-runtime` |
| `18`                               | `^18.0.0 \|\| ^19.0.0`                           | `^18.0.0` / `^18.0.0`     | `^18.3.33` / `^18.3.7`              | automatic   | `"react-jsx"`         | `'automatic'` | `react`, `react/jsx-runtime`, `react/jsx-dev-runtime` |
| `17`                               | `^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0`              | `^17.0.0` / `^17.0.0`     | `^17.0.95` / `^17.0.26`             | automatic   | `"react-jsx"`         | `'automatic'` | `react`, `react/jsx-runtime`, `react/jsx-dev-runtime` |
| `16.8`                             | `^16.8.0 \|\| ^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0` | `^16.8.0` / `^16.8.0`     | `^16.14.72` / `^16.9.25`            | classic     | `"react"`             | `'transform'` | `react`                                               |

Compatibility constraints:

- The minimum is selected from the closed set `19`, `18`, `17`, `16.8`; `16.8` is the Hooks milestone and the lowest valid React 16 target for the sample. There is no bare `16` option because 16.0–16.7 cannot run hooks.
- `react` is the only peer dependency. Libraries that export components rely on the consuming application for `react-dom`; this feature does not import `react-dom` in package code, only in tests.
- Dev dependencies follow the minimum major (user decision): `react`/`react-dom` use `^<min>.0.0` (`^16.8.0` for the 16.8 option), resolving the latest patch of that major, and `@types/*` use the latest types on that major line. Tests exercise the minimum major's latest patch rather than the literal `16.8.0` patch; the sample only uses APIs available since 16.8 (`useMemo`, `ReactElement`).
- `react-dom/server` compatibility across majors:
  - React 16's `react-dom` has no `exports` map and its CJS server entry does not expose a named ESM export under Node's loader; tests must use a default import (`import ReactDOMServer from 'react-dom/server'`) and call `ReactDOMServer.renderToStaticMarkup(...)`. This works on all four majors and both runtimes (verified on React `16.14.0` and `19.3.1`).
- JSX runtime depends on the minimum version:
  - Minimum 17, 18, or 19: automatic runtime. TypeScript projects set `"jsx": "react-jsx"` in `tsconfig.json`; JavaScript projects carry `// @jsxRuntime automatic` in their `.jsx` source and test files because `tsx` transforms `.jsx` with the classic runtime when no tsconfig applies. The Rollup esbuild plugin uses `jsx: 'automatic'`, and the bundle imports `react/jsx-runtime` / `react/jsx-dev-runtime`.
  - Minimum 16.8: classic runtime. TypeScript projects set `"jsx": "react"` and JavaScript projects use classic JSX; generated `.jsx`/`.tsx` source and test files import `React` (`import React from 'react'`) so `React.createElement` is in scope. No `@jsxRuntime` pragma is needed. The Rollup esbuild plugin uses `jsx: 'transform'` (with `React` in scope), and the bundle imports only from `react`.
- `rollup-plugin-esbuild` validates both `jsx` modes with esbuild `0.28.2`; the automatic mode emits `react/jsx-runtime` imports, so the Rollup `external` list includes `react`, `react/jsx-runtime`, and `react/jsx-dev-runtime`; the classic mode needs only `react`.
- With TypeScript, the component return type is `ReactElement` (imported from `react` or referenced as `React.ReactElement`) rather than the global `JSX.Element`, so declarations work across `@types/react` 16–19.
- No new runtime engine floor is introduced; `react` declares no meaningful Node.js engine floor, and the existing generated `engines.node >=20.17.0` / `bun >=1.1.0` remains.

## Prompts

| Id                 | Type    | Message                                                                                           | Options / default                                                                                | Shown when                                                                                                           | `--yes` value | Flag                            |
| ------------------ | ------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------- |
| `react.enabled`    | confirm | `Use React?` (the word `React` is emphasized with the existing bold-cyan field style)             | default `false`                                                                                  | interactive, without `--yes`, when neither `--react` nor `--no-react` is given and no `--react-min-version` is given | `false`       | `--react` / `--no-react`        |
| `react.minVersion` | select  | `Minimum React version?` (the word `React` is emphasized with the existing bold-cyan field style) | `React 19` → `19` (default), `React 18` → `18`, `React 17` → `17`, `React 16.8 (Hooks)` → `16.8` | `react.enabled` is true, interactive, without `--yes`, when `--react-min-version` is absent                          | `19`          | `--react-min-version <version>` |

- **Prompt order:** after `typescript.enabled` and before `eslint.enabled` / `eslint.preset`, so the ESLint preset can be derived from `react.enabled`: `package name` → `typescript.enabled` → `react.enabled` → `react.minVersion` → `eslint.enabled` → `eslint.preset` → `description` → `keywords` → `author` → `package manager` → `install` → `git`. The ESLint dossier's prompt order is updated accordingly; future Vue/Next.js prompts must reconcile mutual exclusion and preset precedence in wrap-up.
- **Default false / default `19`:** `--yes` alone preserves the current default scaffold, and `--react --yes` keeps React 19 as the default minimum, matching the previously agreed React 19-only default. The minimum is opt-in only through the prompt or `--react-min-version`.
- **No other questions:** the supported major union is derived mechanically from the minimum; the sample source, test renderer, and JSX runtime follow the minimum. Asking them would create combinations the template does not test.
- **No derived description change:** the description default continues to follow `typescript.enabled` only (`A TypeScript package.` vs `A JavaScript package.`); React does not add another description variant. `--description` still wins.
- **Flag rules:** no short aliases. Passing both `--react` and `--no-react` is an error (`Conflicting options: --react and --no-react`), not a last-one-wins value. Both forms take no value. `--react-min-version` takes one of the exact values `19`, `18`, `17`, `16.8` (missing value is the standard missing-value error; any other value fails with `Unsupported React minimum version "<value>". Expected one of: 19, 18, 17, 16.8`) and implies `react.enabled = true`. Combining `--react-min-version` with `--no-react` is an error (`Conflicting options: --no-react and --react-min-version`). With a future Vue feature, `--react` / `--react-min-version` and `--vue` must fail as conflicting features rather than silently combining; the exact message is deferred to framework reconciliation.

## Package changes

### Dependencies

All versions in this section are selected from the min-version matrix in [References](#references).

| Package                 | Range                                                                                                                                             | Field              | Reason                                                                                                                                                                                    | Condition                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `react`                 | Selected peer range (`^19.0.0`, `^18.0.0 \|\| ^19.0.0`, `^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0`, or `^16.8.0 \|\| ^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0`) | `peerDependencies` | Runtime peer required by consumers of JSX components and hooks; the library externalizes React and does not bundle it.                                                                    | `react.enabled`                                             |
| `react`                 | Selected dev range (`^19.0.0`, `^18.0.0`, `^17.0.0`, or `^16.8.0`)                                                                                | `devDependencies`  | Local React for JSX transformation, type checking, and tests, tracking the minimum major. Same package as the peer entry but a different field.                                           | `react.enabled`                                             |
| `react-dom`             | Same dev range as `react`                                                                                                                         | `devDependencies`  | Supplies `react-dom/server` (`ReactDOMServer.renderToStaticMarkup`) for tests only; resolves the latest patch of the minimum major and satisfies its `react` peer. Not a peer dependency. | `react.enabled`                                             |
| `@types/react`          | Minimum-major types (`^19.3.4`, `^18.3.33`, `^17.0.95`, or `^16.14.72`)                                                                           | `devDependencies`  | TypeScript declarations for JSX, hooks, and the selected runtime; matched to the minimum major.                                                                                           | `react.enabled && typescript.enabled`                       |
| `@types/react-dom`      | Minimum-major types (`^19.3.0`, `^18.3.7`, `^17.0.26`, or `^16.9.25`)                                                                             | `devDependencies`  | TypeScript declarations for the default `react-dom/server` import in tests; matched to the same major.                                                                                    | `react.enabled && typescript.enabled`                       |
| `rollup-plugin-esbuild` | `^6.2.1`                                                                                                                                          | `devDependencies`  | Transpiles `.jsx`/`.tsx` with `jsx: 'automatic'` (17+) or `jsx: 'transform'` (16.8) in Rollup. Same range as the TypeScript dossier; identical declarations collapse to one entry.        | `react.enabled` (added by TypeScript when both are enabled) |
| `esbuild`               | `^0.28.2`                                                                                                                                         | `devDependencies`  | Required peer of `rollup-plugin-esbuild`; declared explicitly for deterministic resolution. Same range as the TypeScript dossier.                                                         | `react.enabled` (added by TypeScript when both are enabled) |
| `tsx`                   | `^4.23.16`                                                                                                                                        | `devDependencies`  | Node.js test loader for `.jsx`/`.tsx` tests. Same range as the TypeScript dossier; only needed when the generated `test` script targets Node.js.                                          | `react.enabled && test runtime is Node.js`                  |

Not declared:

- `react-test-renderer` (deprecated in React 19) or `jsdom`; tests use `react-dom/server` and need no DOM.
- `@types/react` / `@types/react-dom` in JavaScript-only projects; they are type-checking dependencies.
- `@babel/*` or `@rollup/plugin-babel`; esbuild's JSX transforms (automatic or classic) match the TypeScript dossier's build pipeline and avoid a second transpiler.
- `react-dom` as a peer; only package code imports would justify it, and the sample package imports `react` only.

### package.json fields and scripts

| Field or script                               | Value                                                                                                                                           | Merge rule                                                                                                                                                                                                                                                                             | Condition       |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `peerDependencies.react`                      | Selected peer range from the matrix                                                                                                             | Add `peerDependencies` keyed by package. Error if another feature declares `react` as a peer with a different range (`Conflicting peer dependency "react"`).                                                                                                                           | `react.enabled` |
| `devDependencies`                             | Packages and ranges from the table                                                                                                              | Merge keyed by `(field, package)`. Error if another feature declares the same package in `devDependencies` with a different range (for example `Conflicting dependency "react"`). Identical ranges (`esbuild`, `rollup-plugin-esbuild`, `tsx`, `typescript`) collapse to one entry.    | `react.enabled` |
| `scripts.test`                                | Node.js JS: `"node --import tsx --test tests/index.test.jsx"`; Node.js TS: `"node --import tsx --test tests/index.test.tsx"`; Bun: `"bun test"` | React adapts the TypeScript setup's `test` command when TypeScript is enabled and the base Node.js command when it is not; it does not conflict with TypeScript's test-command replacement. Error if another feature changes the test runner itself (not the test filename extension). | `react.enabled` |
| `scripts.build`                               | `"rollup --config"`                                                                                                                             | Unchanged; the Rollup build contribution supplies JSX transformation and externalization.                                                                                                                                                                                              | always          |
| `main`, `module`, `exports`, `types`, `files` | Unchanged                                                                                                                                       | The bundle still emits `dist/index.js` and `dist/index.d.ts`; React is external, not bundled.                                                                                                                                                                                          | always          |
| `engines`                                     | Unchanged                                                                                                                                       | This setup does not raise the generated package's runtime floor.                                                                                                                                                                                                                       | always          |

The generated JSON must keep deterministic formatting and key order so snapshots and dry-run comparisons are stable.

## Files and templates

| Target              | Source or content                                                                                                                                              | Variant condition                                                            | Rendered                                   | Notes                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `src/index`         | Four language/framework variants: `.js` base, `.jsx` React (automatic or classic by minimum), `.ts` TypeScript, `.tsx` TypeScript+React (automatic or classic) | exactly one of the four combinations, and one runtime variant per React file | No                                         | React owns `.jsx` and `.tsx`; JSX runtime variant is a closed choice from `react.minVersion`.    |
| `tests/index.test`  | Four mirror variants: `.js`, `.jsx`, `.ts`, `.tsx`, matching the source runtime variant                                                                        | same combination as `src/index`                                              | No                                         | Tests import the matching source variant and render with `ReactDOMServer.renderToStaticMarkup`.  |
| `tsconfig.json`     | Contribution to the TypeScript-owned config: add `"jsx": "react-jsx"` (17+) or `"jsx": "react"` (16.8)                                                         | `react.enabled && typescript.enabled`                                        | Yes, through the tsconfig contribution     | Structured compiler-option contribution; never text-patched.                                     |
| `rollup.config.js`  | Contribution to the shared build config: input extension, external list, esbuild `jsx` mode (`'automatic'` or `'transform'`)                                   | `react.enabled`                                                              | Yes, through the build-config contribution | See "Rollup build contribution".                                                                 |
| `README.md`         | Contribution to the generated README requirements and usage snippet                                                                                            | `react.enabled`                                                              | Yes, through the README contribution       | Replaces the vanilla usage example with a React example and notes the selected React peer range. |
| `eslint.config.mjs` | Contribution is the derived preset `react`; the file remains ESLint-owned                                                                                      | `react.enabled && eslint.enabled`                                            | No (ESLint feature renders)                | React does not write or patch `eslint.config.mjs`; see Relations.                                |

### JavaScript source: `src/index.jsx`

Automatic runtime (minimum `17`, `18`, or `19`):

```jsx
// @jsxRuntime automatic
import { useMemo } from 'react';

/**
 * Builds a greeting for a name.
 *
 * @param {string} [name='World'] Person or thing to greet. Default is `'World'`
 * @returns {string} Greeting message.
 */
export function useGreeting(name = 'World') {
  return useMemo(() => `Hello, ${name}!`, [name]);
}

/**
 * Renders a greeting.
 *
 * @param {{ name?: string }} props Component props.
 * @param {string} [props.name='World'] Person or thing to greet. Default is
 *   `'World'`
 * @returns {JSX.Element} Greeting element.
 */
export function SayHi({ name = 'World' }) {
  return <span>{useGreeting(name)}</span>;
}
```

Classic runtime (minimum `16.8`):

```jsx
import React, { useMemo } from 'react';

/**
 * Builds a greeting for a name.
 *
 * @param {string} [name='World'] Person or thing to greet. Default is `'World'`
 * @returns {string} Greeting message.
 */
export function useGreeting(name = 'World') {
  return useMemo(() => `Hello, ${name}!`, [name]);
}

/**
 * Renders a greeting.
 *
 * @param {{ name?: string }} props Component props.
 * @param {string} [props.name='World'] Person or thing to greet. Default is
 *   `'World'`
 * @returns {JSX.Element} Greeting element.
 */
export function SayHi({ name = 'World' }) {
  return <span>{useGreeting(name)}</span>;
}
```

### TypeScript source: `src/index.tsx`

Automatic runtime (minimum `17`, `18`, or `19`):

```tsx
import { useMemo, type ReactElement } from 'react';

/**
 * Builds a greeting for a name.
 *
 * @param name Person or thing to greet. Defaults to `'World'`.
 * @returns Greeting message.
 */
export function useGreeting(name = 'World'): string {
  return useMemo(() => `Hello, ${name}!`, [name]);
}

/**
 * Renders a greeting.
 *
 * @param props Component props.
 * @param props.name Person or thing to greet. Defaults to `'World'`.
 * @returns Greeting element.
 */
export function SayHi({ name = 'World' }: { name?: string }): ReactElement {
  return <span>{useGreeting(name)}</span>;
}
```

Classic runtime (minimum `16.8`):

```tsx
import React, { useMemo } from 'react';

/**
 * Builds a greeting for a name.
 *
 * @param name Person or thing to greet. Defaults to `'World'`.
 * @returns Greeting message.
 */
export function useGreeting(name = 'World'): string {
  return useMemo(() => `Hello, ${name}!`, [name]);
}

/**
 * Renders a greeting.
 *
 * @param props Component props.
 * @param props.name Person or thing to greet. Defaults to `'World'`.
 * @returns Greeting element.
 */
export function SayHi({ name = 'World' }: { name?: string }): React.ReactElement {
  return <span>{useGreeting(name)}</span>;
}
```

### JavaScript tests: `tests/index.test.jsx`

Automatic runtime (minimum `17`, `18`, or `19`):

```jsx
// @jsxRuntime automatic
import assert from 'node:assert/strict';
import { test } from 'node:test';
import ReactDOMServer from 'react-dom/server';

import { SayHi, useGreeting } from '../src/index.jsx';

function GreetingHarness({ name }) {
  return <span>{useGreeting(name)}</span>;
}

test('useGreeting builds the default greeting', () => {
  assert.equal(
    ReactDOMServer.renderToStaticMarkup(<GreetingHarness />),
    '<span>Hello, World!</span>',
  );
});

test('useGreeting builds a given greeting', () => {
  assert.equal(
    ReactDOMServer.renderToStaticMarkup(<GreetingHarness name="Ada" />),
    '<span>Hello, Ada!</span>',
  );
});

test('SayHi renders the greeting', () => {
  assert.equal(
    ReactDOMServer.renderToStaticMarkup(<SayHi name="Ada" />),
    '<span>Hello, Ada!</span>',
  );
});
```

Classic runtime (minimum `16.8`): same file without the `// @jsxRuntime automatic` line and with `import React from 'react';` added so `React.createElement` is in scope:

```jsx
import React from 'react';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import ReactDOMServer from 'react-dom/server';

import { SayHi, useGreeting } from '../src/index.jsx';

// ...same GreetingHarness and tests as above
```

### TypeScript tests: `tests/index.test.tsx`

Automatic runtime (minimum `17`, `18`, or `19`):

```tsx
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type ReactElement } from 'react';
import ReactDOMServer from 'react-dom/server';

import { SayHi, useGreeting } from '../src/index';

function GreetingHarness({ name }: { name?: string }): ReactElement {
  return <span>{useGreeting(name)}</span>;
}

test('useGreeting builds the default greeting', () => {
  assert.equal(
    ReactDOMServer.renderToStaticMarkup(<GreetingHarness />),
    '<span>Hello, World!</span>',
  );
});

test('useGreeting builds a given greeting', () => {
  assert.equal(
    ReactDOMServer.renderToStaticMarkup(<GreetingHarness name="Ada" />),
    '<span>Hello, Ada!</span>',
  );
});

test('SayHi renders the greeting', () => {
  assert.equal(
    ReactDOMServer.renderToStaticMarkup(<SayHi name="Ada" />),
    '<span>Hello, Ada!</span>',
  );
});
```

Classic runtime (minimum `16.8`): same file with `import React from 'react';` added (replacing the type-only import) and `React.ReactElement` as the harness return type; `tsconfig.json` sets `"jsx": "react"`.

- Automatic `.jsx` files require the `// @jsxRuntime automatic` pragma for `tsx` on Node.js; automatic `.tsx` files rely on `tsconfig.json`'s `"jsx": "react-jsx"` and do not need the pragma.
- Classic `.jsx` files need no pragma under `tsx` (classic is its default) and work on Bun with React 16; classic `.tsx` files rely on `"jsx": "react"` and the `React` import.
- The hook test renders a small harness component because hooks can only be called inside a React render; `renderToStaticMarkup` runs the hook without a DOM.
- JSDoc and explicit return types follow the repository standards; the exact lint ordering of imports is finalized by `eslint --fix` when ESLint is enabled.

### TypeScript config contribution

When `react.enabled && typescript.enabled`, contribute to `tsconfig.json`:

| Option                | Value                                                                  | Merge rule                                                                                                                                               |
| --------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `compilerOptions.jsx` | `"react-jsx"` for minimum `17`/`18`/`19`; `"react"` for minimum `16.8` | Add key; error if another feature sets `jsx` to a different value (`Conflicting tsconfig option "jsx"`). The TypeScript setup owns the rest of the file. |

- `include: ["src/", "tests/"]` already covers `.tsx` files.
- `rollup-plugin-dts` reads the same `tsconfig.json` and bundles declarations from `src/index.tsx`; both `"react-jsx"` and `"react"` work with the matching `@types/react` and `@types/react-dom` major lines.
- JavaScript-only React projects do not generate or modify `tsconfig.json`.

### Rollup build contribution

`rollup.config.js` is owned by the base build feature and optionally extended by the TypeScript dossier. React makes structured contributions rather than replacing the file:

| Contribution            | Value / change                                                                                                                                              | Condition                             | Conflict / merge rule                                                                                                                                                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source input            | `src/index.jsx` for JavaScript React, `src/index.tsx` for TypeScript React                                                                                  | `react.enabled`                       | Extends the source-extension choice; error if another feature sets a different input (`Conflicting rollup input`) or if React and another source-extension owner are both selected.                                       |
| esbuild plugin          | `jsx: 'automatic'` for minimum `17`/`18`/`19`, or `jsx: 'transform'` for minimum `16.8`; options merged with the existing esbuild step's `target: 'esnext'` | `react.enabled`                       | When TypeScript is enabled, augment the existing `esbuildPlugin` options; when disabled, add the single esbuild plugin step to the base config. Error if a second transpiler or a different `jsx` setting is contributed. |
| Declaration input       | `src/index.tsx` for the `dist/index.d.ts` config                                                                                                            | `react.enabled && typescript.enabled` | Updates the TypeScript dossier's declaration config input; error if the declaration input disagrees with the JS input.                                                                                                    |
| `external` dependencies | Automatic: add `react`, `react/jsx-runtime`, `react/jsx-dev-runtime`. Classic: add `react` only.                                                            | `react.enabled`                       | Union with any existing external list, deduplicated; error if another contribution marks `react` as bundled or sets an incompatible external list.                                                                        |
| Output config           | Keep `dist/index.js` ESM with sourcemap and `dist/index.d.ts` when TypeScript is enabled                                                                    | always                                | Unchanged; error if another feature changes the output targets.                                                                                                                                                           |

Illustrative JavaScript-React config shapes (the TypeScript variant keeps the two-config declaration setup):

```javascript
// Minimum 17, 18, or 19 — automatic runtime
import { defineConfig } from 'rollup';
import esbuildPlugin from 'rollup-plugin-esbuild';

export default defineConfig({
  input: 'src/index.jsx',
  output: {
    file: 'dist/index.js',
    format: 'es',
    sourcemap: true,
  },
  external: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  plugins: [esbuildPlugin({ target: 'esnext', jsx: 'automatic' })],
});
```

```javascript
// Minimum 16.8 — classic runtime
import { defineConfig } from 'rollup';
import esbuildPlugin from 'rollup-plugin-esbuild';

export default defineConfig({
  input: 'src/index.jsx',
  output: {
    file: 'dist/index.js',
    format: 'es',
    sourcemap: true,
  },
  external: ['react'],
  plugins: [esbuildPlugin({ target: 'esnext', jsx: 'transform' })],
});
```

The automatic bundle imports `react` and `react/jsx-runtime` as external modules; the classic bundle imports `react` only. React is never bundled.

### Exactly one winner

- `src/index` is a logical target with four language/framework variants selected by the closed pair (`typescript.enabled`, `react.enabled`): `.js`, `.ts`, `.jsx`, `.tsx`. Exactly one matches; zero or multiple matches is a configuration error. `react.minVersion` selects exactly one JSX-runtime template for the React variant (automatic for `17`/`18`/`19`, classic for `16.8`). The generated tree never contains two source siblings.
- `tests/index.test` follows the same four-variant rule and always matches the selected source variant and JSX-runtime template.
- Shared configs (`package.json`, `tsconfig.json`, `rollup.config.js`, `README.md`, `eslint.config.mjs`) are produced by merging structured contributions, never by writing a second copy or patching another feature's file.

## Shared-document contributions

- **package.json:** Keyed contributions for `peerDependencies.react`, conditional `devDependencies`, and `scripts.test`. Conflicts fail with an error naming the field or package and both values (for example `Conflicting peer dependency "react"`, `Conflicting dependency "react"`, `Conflicting package.json field "scripts.test"`). The same package may appear once in `peerDependencies` and once in `devDependencies` with different ranges (for example peer `^18.0.0 || ^19.0.0` vs dev `^18.0.0`); merge keys are per field.
- **.gitignore:** No contribution. React adds no generated artifacts or cache files.
- **Git hooks:** No contribution. React adds no `prepare` step and no hook command; Husky + lint-staged is a separate dossier.
- **lint-staged:** No contribution. A future lint-staged dossier may lint `.jsx`/`.tsx` files through the existing `lint` scripts; it should include JSX/TSX globs when React is enabled.
- **Build config:** Structured Rollup contributions in the table above: source input extension, esbuild `jsx` mode (`'automatic'` or `'transform'`)/plugin presence, declaration input, and external React entries. Error if two contributions set different input values, different `jsx` modes, duplicate transpilers, or try to bundle React.
- **Test setup:** Source/test variant selection, JSX-runtime template selection, runtime-dependent `test` command, `tsx` dependency for Node.js tests, and `react-dom` dev dependency for the renderer. Error if another feature replaces the test runner or test file variants; React composes with TypeScript's test command by changing the file extension only.
- **TypeScript config:** Adds `compilerOptions.jsx` (`"react-jsx"` or `"react"` per minimum) to `tsconfig.json` and the minimum-major `@types/*` dev dependencies when TypeScript is enabled. Error if another contribution sets a different `jsx` value.
- **README:** Structured contributions to two sections: the Requirements/peer note (mentions the selected React peer range, e.g. "React 19" or "React 16.8 or newer") and the Usage snippet (replaces the vanilla `sayHi` example with a React component example, using the `.jsx`/`.tsx` variant's language or a neutral JavaScript example with JSX). The base README template must expose requirements and usage as mergeable entries; duplicate or conflicting usage contributions (for example React and Vue) are an error naming the section.

## Relations and ordering

- **Requires:** the core package scaffold, its Rollup build, and shared-document merge support for `package.json` (peer/dev dependencies and test command), source/test variants, build config, and README usage/requirements. It does not require TypeScript or ESLint.
- **Implications:** when ESLint is enabled, `react.enabled` derives `eslint.preset = "react"` unless an explicit compatible preset or a higher-precedence framework (for example a future Next.js feature) supersedes it.
- **Conflicts:** React with Vue/Vue2 (both frameworks own the sample usage and source extensions; the generated package cannot be both). React with another feature that owns the JSX transform or source-extension slot. `--react` with `--no-react`; `--no-react` with `--react-min-version`; invalid or missing `--react-min-version`. An explicit `--eslint-config` preset incompatible with React (for example `node`) when both React and ESLint are enabled. A future Next.js feature is React-based and should imply/reuse `react.enabled` while deriving the `next` ESLint preset instead of `react`.
- **TypeScript interaction:** reads `typescript.enabled` and `react.minVersion`. React extends source extensions from `.js`/`.ts` to `.jsx`/`.tsx`, adds `compilerOptions.jsx` (`"react-jsx"` or `"react"`), adds minimum-major `@types/react`/`@types/react-dom`, and reuses `rollup-plugin-esbuild`, `esbuild`, `rollup-plugin-dts`, `tsx`, and `typescript ~6.0.3` without duplicating entries. `rollup-plugin-dts` bundles declarations from `.tsx`; `tsc --noEmit` checks `.tsx`. No TypeScript version change is needed.
- **ESLint interaction:** reads `react.enabled`. ESLint derives preset `react`; `eslint.config.mjs` renders the `react` factory with the generated ignore/rule options (including a `no-unused-vars` React allowance for classic JavaScript JSX). `eslint-config-any` bundles the React plugins (and ESLint declares `typescript` because of its peer requirement). With TypeScript, the `react` preset's TypeScript layers apply to `.tsx`; with JavaScript only, its JS layers apply to `.jsx`. The ESLint preset does not depend on `react.minVersion`. The ESLint dossier's prompt order is reconciled to put `react.enabled` and `react.minVersion` before `eslint.enabled`/`eslint.preset`.
- **Husky + lint-staged / Commitlint:** no direct interaction. A future hook dossier may run lint or tests on staged `.jsx`/`.tsx` files; no hook wiring is added here.
- **Prompt order:** `package name` → `typescript.enabled` → `react.enabled` → `react.minVersion` → `eslint.enabled` → `eslint.preset` → `description` → `keywords` → `author` → `package manager` → `install` → `git`. The future Vue prompt must resolve mutual exclusion with React before the ESLint preset prompt; a future Next.js prompt must precede preset derivation and yield the `next` preset.
- **Derived values:** peer range, dev/type dependency ranges, source/test runtime variant and content, Rollup esbuild `jsx` mode and externals, tsconfig `jsx`, README peer note, and the classic-vs-automatic transform follow `react.minVersion`; variant extensions, README usage snippet, and the ESLint preset follow `react.enabled`; test command extension and `@types/*` presence also follow `typescript.enabled`.

## Commands and post-install

- No scaffold-time command is added. The command sequence stays `git init` (when enabled) followed by `<manager> install` (when enabled). React does not transpile, build, or test during generation.
- No `prepare` script and no hook command are added.
- Generated scripts:
  - `build`: `rollup --config` (unchanged; now bundles the `.jsx`/`.tsx` entry with React external).
  - `test`: Node.js JavaScript React: `node --import tsx --test tests/index.test.jsx`; Node.js TypeScript React: `node --import tsx --test tests/index.test.tsx`; Bun: `bun test`.
  - `type-check`: unchanged `tsc --noEmit` when TypeScript is enabled (checks `.tsx` using the selected `jsx` option).
  - `lint` / `lint:fix`: provided by ESLint when enabled; `eslint.config.mjs` uses the `react` preset.
- Next-step output should include the runtime-appropriate test command and build/type-check/lint entries already contributed by the other features; no extra React-specific next-step command is needed beyond those. Dry-run lists the React variant files.
- If install is declined, files are still written; the generated `test` and `build` commands fail with missing binaries (`tsx`, `rollup`, `esbuild`) until dependencies are installed. The generated README documents the install command.
- If Git is declined or unavailable, nothing changes: there are no hooks, prepare steps, or ignore changes.
- Dry-run writes nothing and must not spawn `tsc`, `rollup`, `esbuild`, `tsx`, or `react-dom/server`.

## Edge cases

- **`--yes`, explicit flags, and non-TTY:** `--yes` alone yields no React and preserves current output. `--react --yes` yields JavaScript React with minimum `19` unless `--typescript` is also passed, in which case it yields TypeScript React (`.tsx`). `--react-min-version 16.8 --yes` implies React enabled and yields the classic runtime at minimum `16.8`; `--react-min-version 18 --react --yes` yields minimum `18`. `--no-react` forces no React and conflicts with `--react` (`Conflicting options: --react and --no-react`) and with `--react-min-version` (`Conflicting options: --no-react and --react-min-version`). An unknown value fails with the documented `Unsupported React minimum version` error; a missing value fails with the standard missing-value error. A non-TTY run without `--yes` still fails with the existing actionable message; a non-TTY run with `--yes` and `--react` / `--react-min-version` works with no prompts. With `--react --eslint --yes`, the ESLint preset is derived as `react` without prompting; `--react --eslint --eslint-config node` fails with the incompatible-preset error.
- **Dependencies not installed:** generated files remain valid; `build` fails until `rollup`, `esbuild`, and `rollup-plugin-esbuild` are installed, and `test` fails until `react`, `react-dom`, and (on Node.js) `tsx` are installed. `react` and `react-dom` are dev dependencies for local work; the peer dependency is what consumers install.
- **Git declined or unavailable:** no effect; no hooks, no prepare script, no extra ignore entries.
- **Module system and package manager differences:** generated package is ESM (`"type": "module"`). The automatic bundle imports `react` and `react/jsx-runtime`; the classic bundle imports `react` only. npm, pnpm, yarn, and Bun resolve local binaries through their script runner. Node.js tests require `tsx` because Node cannot transform JSX; Bun runs `.jsx`/`.tsx` natively with `bun test`. `react-dom/server` is isomorphic and needs no DOM in either runtime.
- **JSX runtime selection:** for minimum `17`/`18`/`19`, `tsx` transforms `.jsx` with the classic runtime unless the `// @jsxRuntime automatic` pragma is present, so generated `.jsx` source and test files carry it; `tsconfig.json` sets `"jsx": "react-jsx"` for `.tsx`. For minimum `16.8`, the classic runtime is required because React 16 has no `react/jsx-runtime`; generated `.jsx` files omit the pragma, generated `.jsx`/`.tsx` files import `React`, and `tsconfig.json` sets `"jsx": "react"`. Bun handles both modes with React 16/19; the classic build config uses esbuild `jsx: 'transform'`.
- **React 16.8 compatibility details:** hooks are available only from 16.8.0; the sample uses only `useMemo` (16.8+) and `ReactElement` types. `react-dom/server` must be imported as a default (`import ReactDOMServer from 'react-dom/server'`) because React 16's server entry lacks named ESM exports under Node; `ReactDOMServer.renderToStaticMarkup` then works on React 16, 17, 18, 19 and on Node/Bun. The 16.8 option's dev dependency `^16.8.0` resolves the latest 16.x (`16.14.0`), so tests exercise 16.14 rather than the literal 16.8.0 patch; a future test matrix could add exact-patch testing if required.
- **React peer range and consumer setup:** the peer range is the union of the selected minimum major through 19 (e.g. `^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0` for minimum 16.8); consumers below the minimum get a peer-range warning/error. `react-dom` is intentionally not a peer; the consuming app provides it unless it only uses server rendering. Internal dev uses the selected minimum major's latest patch, satisfying its `react-dom` peer.
- **TypeScript declarations:** bundled `dist/index.d.ts` references `ReactElement` from `@types/react` matched to the minimum major; TypeScript consumers on other supported majors use their own React types. The generated package does not bundle `@types/*`. Return types avoid the global `JSX.Element` namespace so they resolve across `@types/react` 16–19.
- **ESLint preset derivation:** if ESLint is enabled and React is enabled, the preset is `react`; a user cannot select `browser`/`node`/`react` differently unless it matches `react`. `--eslint-config react` with `--react` is accepted and derived; `--eslint-config next` belongs to a future Next.js feature and should conflict or be resolved there. The minimum React version does not change the ESLint preset.
- **Framework conflicts:** React + Vue/Vue2 is rejected as a feature conflict by wrap-up. A future Next.js feature is React-based; it must imply React support and select the `next` ESLint preset, not `react`. Another browser framework with its own JSX transform and source extensions must conflict rather than duplicate build steps.
- **Base engine and toolchain changes:** `@types/node` alignment and `tsx` replacement when Node.js type stripping advances remain owned by the TypeScript dossier and base template; React does not change them. React 16.14 and 19.3.1, with `react-dom/server`, were verified on Node.js 26.15.0 and Bun 1.4.5; all supported React lines have no meaningful engine floor above the template's.

## Acceptance criteria

- **Minimal generated JavaScript React project (default minimum):** `create-js-pkg demo --react --yes --no-install --no-git` creates `src/index.jsx` and `tests/index.test.jsx` with the automatic-runtime contents above (including `// @jsxRuntime automatic` and the default `ReactDOMServer` import), no `src/index.js`, `tests/index.test.js`, `.ts`, or `.tsx` files, and no `tsconfig.json` or new config file. `package.json` declares `peerDependencies.react = "^19.0.0"`, dev dependencies `react ^19.0.0`, `react-dom ^19.0.0`, `esbuild ^0.28.2`, `rollup-plugin-esbuild ^6.2.1` (and `tsx ^4.23.16` for Node.js-generated projects), no `@types/*`, and the runtime-appropriate `scripts.test` (`node --import tsx --test tests/index.test.jsx` or `bun test`). `README.md` shows the React usage example and React 19 peer requirement.
- **Default stays unchanged:** `create-js-pkg demo --yes --no-install --no-git` and `--no-react` produce exactly the current vanilla JavaScript tree, scripts, and `package.json`, with no React dependencies or files.
- **Minimum version variants:** `--react --react-min-version 18 --yes` and `17` emit the automatic runtime with peer ranges `^18.0.0 || ^19.0.0` / `^17.0.0 || ^18.0.0 || ^19.0.0` and dev `react`/`react-dom` `^18.0.0` / `^17.0.0`. `--react --react-min-version 16.8 --yes` emits the classic runtime (`import React`, no `@jsxRuntime` pragma), peer `^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0`, dev `react`/`react-dom` `^16.8.0`, Rollup `external: ['react']` with esbuild `jsx: 'transform'`, and README wording for React 16.8+. `--react-min-version 16.8` without `--react` enables React.
- **TypeScript + React generated project:** `create-js-pkg demo --typescript --react --yes --no-install --no-git` creates `src/index.tsx` and `tests/index.test.tsx` with the automatic-runtime contents above, `tsconfig.json` includes `"jsx": "react-jsx"`, and `package.json` has `@types/react ^19.3.4`, `@types/react-dom ^19.3.0`, a single `typescript ~6.0.3`, `rollup-plugin-esbuild ^6.2.1`, `esbuild ^0.28.2`, `tsx ^4.23.16`, `scripts.test` set to `node --import tsx --test tests/index.test.tsx` for Node.js or `bun test` for Bun, and the React peer/dev entries. `rollup.config.js` includes `jsx: 'automatic'`, inputs `src/index.tsx`, and externals `react`, `react/jsx-runtime`, `react/jsx-dev-runtime`. With `--react-min-version 16.8`, `tsconfig.json` has `"jsx": "react"`, `@types/react ^16.14.72` / `@types/react-dom ^16.9.25`, classic `.tsx` templates with `React` imports, and Rollup `jsx: 'transform'` with `external: ['react']`.
- **Generated project works:** after install, on Bun (`bun run build`, `bun test`) and Node.js (`npm run build`, `npm test` when generated for Node.js; build works with either manager): `dist/index.js` exists, imports React externally as described for the selected runtime (automatic: `react` and `react/jsx-runtime`; classic: `react` only), does not inline React, and exports `SayHi`/`useGreeting`; all three tests pass under both runtimes (verified for React 16.14 classic and React 19.3.1 automatic); with TypeScript, `type-check` passes, `dist/index.d.ts` exists and declares both exports, and with ESLint, `lint` exits 0 and `eslint.config.mjs` renders the `react` factory.
- **Combined with related features:** shared-document merges preserve other features' scripts, dependencies, peer dependencies, README sections, tsconfig options, and Rollup steps. Conflicts in `peerDependencies.react`, dev dependencies, `scripts.test` runner, Rollup input/transpiler/`jsx`/external ownership, `tsconfig.json` `jsx`, README usage/requirements, or the ESLint preset derivation throw the documented error instead of silently overwriting. Duplicate identical dependency ranges collapse to one entry. React + ESLint derives the `react` preset without prompting; React + TypeScript uses the `.tsx` variants and merged build/dependency entries.
- **Dry-run output:** `--dry-run --react` lists `src/index.jsx`, `tests/index.test.jsx`, and the existing files, with the normal commands (`git init`, `<manager> install`), writes nothing, and spawns nothing. `--dry-run --typescript --react --react-min-version 16.8` lists the classic `.tsx` variants and `tsconfig.json`. `--react --yes --no-install --no-git` produces a plan with no commands.
- **Automated tests:** unit tests cover `react.enabled` default, `--react`, `--no-react`, conflicting flags, `react.minVersion` prompt options/default, `--react-min-version` values and enablement, conflicting `--no-react` + `--react-min-version`, unknown/missing version values, `--yes` default (React 19) and enabled variants, non-TTY behavior, the four source/test variant winners and variant errors, automatic vs classic rendered contents for `.jsx`/`.tsx` (including no pragma and `React` import in classic), the full min-version implementation matrix (peer ranges, dev/type ranges, JSX runtime, tsconfig `jsx`, Rollup `jsx`/externals, README peer note), README contributions, `package.json` peer/dev/test-script contributions, conditional `@types`, `tsx`, and Node.js/Bun test commands, and ESLint preset derivation/conflict with `--eslint-config`. Shared-merge tests cover success and every conflict message. Integration tests generate JavaScript React and TypeScript React for minimum `19` and minimum `16.8` (and representative `17`/`18` config assertions), plus React + ESLint and React + TypeScript + ESLint combinations for both runtimes, assert file trees and contents, and run build, tests, type-check, and lint after install.

## Open questions

None. The minimum React options (`19`, `18`, `17`, `16.8`), dev/type dependencies matching the minimum major, conditional automatic-vs-classic JSX runtime, `react` as the sole peer dependency, the component + hook sample, the `react-dom/server` default import, and the `.jsx` pragma / `.tsx` tsconfig approach are resolved above.

## Wrap-up handoff

- **Shared wiring or registry edits deferred to wrap-up:**
  - Add the React feature descriptor, source/test templates (automatic and classic runtime variants), and mirrored tests at the contract-defined paths; this session adds only this dossier.
  - Register `--react` / `--no-react` / `--react-min-version <version>` in `src/args.ts` and `HELP_TEXT`, including conflicting-flags and invalid-value errors; update `README.md` options and examples.
  - Insert the `react.enabled` and `react.minVersion` prompts after `typescript.enabled` and before `eslint.enabled` / `eslint.preset`; update `src/scaffold/prompts.ts`, `src/scaffold/config.ts`, and authored specs. Reconcile future Vue/Next.js prompt ordering and conflicts.
  - Add structured merge support for `peerDependencies`, package-field-keyed `devDependencies` (identical-range collapse), composed `scripts.test` extension changes, four-variant source/test selection plus JSX-runtime template selection, Rollup source input/external/esbuild options/declaration input, `tsconfig.json` compiler options, and README requirements/usage contributions.
  - Encode the min-version matrix (peer range, dev/type ranges, JSX runtime, tsconfig `jsx`, Rollup `jsx`/externals, README peer note) as feature data rather than scattered conditionals; validate version values against the closed set.
  - Expose `react.enabled` to the ESLint feature for preset derivation and to future Next.js/hooks features; include the React variant details in next-step output where relevant.
  - Update `.agents/context/architecture.md`, `docs/architecture.md`, `docs/specs/`, and README once implemented; link this dossier from the tooling docs.
- **Cross-tool reconciliation needed:**
  - ESLint: confirm `eslint.config.mjs` renders `anyConfig.react()` when `react.enabled` derives the preset, accept `--eslint-config react`, and reject incompatible explicit presets; allow JSX/TSX globs in future lint-staged entries. The ESLint dossier's prompt order was updated to place the React prompts before ESLint prompts.
  - TypeScript: compose `tsconfig.json` `jsx: "react-jsx"` (17+) or `"react"` (16.8) and `.tsx` variant extensions; share the same `typescript ~6.0.3`, `rollup-plugin-esbuild`, `esbuild`, and `tsx` ranges rather than adding duplicates; use the min-version-major `@types/*` ranges.
  - Vue/Vue2: enforce mutual exclusion with React (feature conflict at generation); do not merge README usage or source-extension ownership.
  - Next.js (future): imply/reuse `react.enabled` and `react.minVersion` (subject to Next.js's own React floor), select the `next` ESLint preset instead of `react`, and extend source/build contributions rather than duplicating React's.
  - Husky + lint-staged: include `.jsx`/`.tsx` globs when React is enabled and decide whether hooks run tests; no wiring inside this feature.
  - Prettier/ESLint: `eslint-config-any` React preset owns lint/formatting; no React-specific formatter config.
- **Blockers:**
  - No accepted composable-feature contract exists yet: specs [0001](../specs/0001-scaffolding-mvp.md) and [0002](../specs/0002-guided-prompts.md) and ADRs [0001](../adr/0001-scaffolding-architecture.md)–[0003](../adr/0003-guided-prompts-and-git-identity.md) describe one fixed `vanilla-js` template. Implementation must wait for that contract and stays `designed` until then.
- **Suggested atomic commits:**
  1. `docs(tooling): design React tool setup`
  2. `feat(tools): add React feature descriptor and source/test template variants` (with runtime and minimum-version tests)
  3. `feat(cli): add React flag, minimum-version flag, and prompts` (with args, prompt, and non-TTY tests)
  4. `feat(scaffold): merge React peer, build, tsconfig, test, and README contributions` (with merge tests)
  5. `feat(scaffold): compose React minimum versions with TypeScript and ESLint presets` (with combined integration tests)
  6. `docs: document the React setup` (README, architecture map, spec updates, dossier status)
