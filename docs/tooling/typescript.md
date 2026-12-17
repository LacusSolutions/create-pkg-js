# TypeScript setup

- **Slug:** `typescript`
- **Status:** `designed`
- **Kind:** language
- **Requires:** none (applies to the core package scaffold and its Rollup build)
- **Conflicts with:** none
- **Last verified:** 2026-12-16

## Purpose

Selecting this setup turns the generated vanilla JavaScript package into a TypeScript package with this configuration:

- `src/index.ts` and `tests/index.test.ts` replace the JavaScript source and test variants.
- `tsconfig.json` provides strict compiler options for the generated `src/` and `tests/` directories.
- `type-check` runs `tsc --noEmit`.
- The Rollup build uses Node.js ESM and declaration steps: `rollup-plugin-esbuild` produces `dist/index.js`, and `rollup-plugin-dts` produces `dist/index.d.ts`.
- `package.json` gains the `type-check` script, declaration entry points, and the compiler and Rollup dependencies.
- Tests still use `node:test` and `node:assert/strict`; on Node.js they run through `tsx`, and on Bun they run with `bun test`.

When this setup is not selected, the generated project must be byte-for-byte identical to the current vanilla JavaScript output.

Out of scope: browser/UMD bundles, Babel, Terser, CommonJS output, JSX/framework compiler options, linting, path aliases, project references, incremental builds, declaration maps, `vue-tsc`, changing the generated package's runtime engines, and running the compiler during scaffolding.

No runtime modules are added in this session because the composable-feature contract does not exist yet. This dossier is the implementation handoff for that contract.

## References

Official documentation checked on 2026-12-16:

- [Announcing TypeScript 6.0](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/) — new defaults (`strict`, `module: esnext`, `types: []`, `rootDir: .`), deprecated `baseUrl` and `moduleResolution: node`, and the transition to 7.0.
- [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) — TS 7.0 is native, requires TS 6-compatible configuration, and ships no compiler API until 7.1.
- [TSConfig Reference](https://www.typescriptlang.org/tsconfig/) and [What is a tsconfig.json](https://www.typescriptlang.org/docs/handbook/tsconfig-json.html).
- [Node.js TypeScript documentation](https://nodejs.org/api/typescript.html) — type stripping is enabled by default in v22.18.0 and stable later; full TypeScript support recommends a third-party loader such as `tsx`.
- [Node.js test runner documentation](https://nodejs.org/api/test.html).
- [`rollup-plugin-esbuild`](https://github.com/egoist/rollup-plugin-esbuild#readme) — peer dependencies `rollup` and `esbuild`.
- [`rollup-plugin-dts`](https://github.com/Swatinem/rollup-plugin-dts#readme) — peers `rollup` `^3 || ^4`, `typescript` `^4.5 || ^5 || ^6 || ^7`, optional `@typescript/typescript6 ^6`; engines `node >=20`.
- [`rollup-plugin-delete`](https://github.com/vladshcherbin/rollup-plugin-delete#readme) — peer `rollup *`; engines `node >=18`.

Versions verified against the npm registry on 2026-12-16 and in a throwaway generated project on Node.js 26.15.0, Node.js 20.17.0, and Bun 1.4.5:

| Package                 | Version checked | Notes                                                                                                               |
| ----------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| `typescript`            | `6.0.3`         | Latest 6.x. Latest overall is `7.0.2` (`beta` `7.1.0-beta`, `rc` `7.1.1-rc`).                                       |
| `@types/bun`            | `1.4.5`         | Depends on `bun-types@1.4.5`, which depends on `@types/node`; supplies the copied `"types": ["bun"]` configuration. |
| `@types/node`           | `20.19.43`      | Latest on the Node 20 line, matching the template engines. Latest overall is `26.6.12`; Node 22 line is `22.20.8`.  |
| `rollup-plugin-esbuild` | `6.2.1`         | Peers: `rollup ^1.20 \|\| ^2 \|\| ^3 \|\| ^4`, `esbuild >=0.18`; engines `node >=14.18`.                            |
| `esbuild`               | `0.28.2`        | Required peer of `rollup-plugin-esbuild`; engines `node >=18`.                                                      |
| `rollup-plugin-dts`     | `6.5.1`         | Peers: `rollup ^3 \|\| ^4`, `typescript ^4.5 \|\| ^5 \|\| ^6 \|\| ^7`; engines `node >=20`.                         |
| `rollup-plugin-delete`  | `3.0.2`         | Peer: `rollup *`; engines `node >=18`.                                                                              |
| `tsx`                   | `4.23.16`       | Engines `node >=18`; runs TypeScript tests through Node's test runner.                                              |
| `rollup`                | `4.71.1`        | Resolved by the base template's `^4.70.0`; engines `node >=18`.                                                     |
| `typescript-eslint`     | `8.76.0`        | Peer range `>=4.8.4 <6.1.0`; explains why `typescript` is fixed to `~6.0.3`.                                        |

Version policy and constraints:

- `typescript` is fixed with a tilde: `~6.0.3`. Some tools are not yet compatible with `6.1.0` or later (for example `typescript-eslint` declares `<6.1.0`), so this setup pins `~6.0.3` for the same reason.
- TypeScript 7.0.2 ships no compiler API until 7.1 and hard-errors on options deprecated in 6.0. The generated `tsconfig.json` uses `"ignoreDeprecations": "6.0"` because it retains `baseUrl`, `moduleResolution: "node"`, and `target: "ES5"`. Do not move to TypeScript 7 without replacing those options and rechecking the Rollup plugins.
- The generated package currently declares `engines.node >=20.17.0` and `engines.bun >=1.1.0`.
- `@types/node` must stay on the major line of the lowest supported Node.js version so the compiler does not admit APIs unavailable at the declared engine. This dossier keeps `^20.19.43` until the base template changes engines.
- Node.js 20.17 cannot execute `.ts` tests natively; type stripping is on by default only from Node.js 22.18.0.
- The source stays ESM and must run on Node.js and Bun from the same built output.
- Browser/UMD builds, Babel/Terser passes, CommonJS output, and `@rollup/plugin-typescript` are omitted because this scaffold has no browser support and emits ESM only. `rollup-plugin-esbuild` handles TypeScript transpilation for the Node.js build, while `tsc --noEmit` performs type-checking and `rollup-plugin-dts` emits declarations.

## Prompts

| Id                   | Type    | Message                                                                                         | Options / default | Shown when                                                                               | `--yes` value | Flag                               |
| -------------------- | ------- | ----------------------------------------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------- | ------------- | ---------------------------------- |
| `typescript.enabled` | confirm | `Use TypeScript?` (the word `TypeScript` is emphasized with the existing bold-cyan field style) | default `false`   | interactive, without `--yes`, when neither `--typescript` nor `--no-typescript` is given | `false`       | `--typescript` / `--no-typescript` |

- **Prompt order:** after the package name prompt and before the description prompt. This lets the description default follow the language answer instead of leaving `A JavaScript package.` on a TypeScript project.
- **Derived description default:** when `--description` is absent, the description defaults to `A TypeScript package.` if `typescript.enabled` is true, otherwise the existing `A JavaScript package.`. With `--description`, the flag wins.
- **No other questions:** compiler options, declaration output, and test loader are fixed by this dossier. Asking them would allow combinations the template does not test.
- **Default false:** keeps the current default scaffold and existing `--yes` output unchanged. TypeScript is opt-in through the prompt or `--typescript`.
- **Flag rules:** no short alias. Passing both `--typescript` and `--no-typescript` is an error (`Conflicting options: --typescript and --no-typescript`), not a last-one-wins value. Both forms have no value argument.

## Package changes

### Dependencies

| Package                 | Range       | Field             | Reason                                                                                                                                                                                                                                               |
| ----------------------- | ----------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typescript`            | `~6.0.3`    | `devDependencies` | Compiler for `tsc --noEmit` and `rollup-plugin-dts`. Fixed to `~6.0.3` because tools such as `typescript-eslint` are not yet compatible with `6.1.0` or later.                                                                                       |
| `@types/bun`            | `^1.4.5`    | `devDependencies` | Required by the generated `tsconfig.json` (`"types": ["bun"]`); `bun-types` also provides Node.js declarations.                                                                                                                                      |
| `@types/node`           | `^20.19.43` | `devDependencies` | Explicit Node.js types aligned with `engines.node >=20.17.0`. Also constrains `bun-types`' `@types/node: *` dependency to the Node 20 line (resolved to `20.19.43` in the generated project). Bump the major line if wrap-up raises the base engine. |
| `rollup-plugin-esbuild` | `^6.2.1`    | `devDependencies` | Rollup build step that transpiles `src/index.ts` into `dist/index.js` with `target: 'esnext'`.                                                                                                                                                       |
| `esbuild`               | `^0.28.2`   | `devDependencies` | Required peer of `rollup-plugin-esbuild` (`>=0.18`). Declared explicitly so every package manager resolves it deterministically.                                                                                                                     |
| `rollup-plugin-dts`     | `^6.5.1`    | `devDependencies` | Declaration step that bundles TypeScript declarations into `dist/index.d.ts`.                                                                                                                                                                        |
| `rollup-plugin-delete`  | `^3.0.2`    | `devDependencies` | Build step that clears `dist/` before building so stale declarations and bundles do not survive.                                                                                                                                                     |
| `tsx`                   | `^4.23.16`  | `devDependencies` | Only when `typescript.enabled` is true and the generated `test` script targets Node.js. Loads `.ts` tests for `node:test` on Node.js 20.17+, which lacks native type stripping. Bun projects use `bun test` and do not add it.                       |

`@rollup/plugin-typescript` and `tslib` are not added because that plugin is only needed for browser/UMD builds, which are out of scope here. `rollup-plugin-esbuild` transpiles the ESM bundle, `rollup-plugin-dts` emits types, and `tsc --noEmit` type-checks.

### package.json fields and scripts

| Field or script      | Value                                                                        | Merge rule                                                                                                                                                                                                        | Condition            |
| -------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `scripts.type-check` | `"tsc --noEmit"`                                                             | Add key. Error if another feature already defines `type-check` with a different command.                                                                                                                          | `typescript.enabled` |
| `scripts.test`       | Node.js: `"node --import tsx --test tests/index.test.ts"`; Bun: `"bun test"` | Replace the base test command for this feature's generated project. Error if another feature also replaces `test` with a different command.                                                                       | `typescript.enabled` |
| `scripts.build`      | `"rollup --config"`                                                          | Unchanged from the base template; the Rollup config contribution supplies the TypeScript build and declaration steps.                                                                                             | always               |
| `types`              | `"./dist/index.d.ts"`                                                        | Add key, pointing at the template's `dist/` output directory. Error if another feature sets a different `types` target.                                                                                           | `typescript.enabled` |
| `exports["."]`       | `{ "types": "./dist/index.d.ts", "default": "./dist/index.js" }`             | Convert the base `"."` string export to this condition object, preserving `./dist/index.js` as `default`. Keep `types` first. Error if another contribution changes the target or adds another `types` condition. | `typescript.enabled` |
| `main`, `module`     | `"./dist/index.js"`                                                          | Unchanged.                                                                                                                                                                                                        | always               |
| `files`              | `["dist"]`                                                                   | Unchanged; declarations are emitted inside `dist/`.                                                                                                                                                               | always               |
| `engines`            | `{ "node": ">=20.17.0", "bun": ">=1.1.0" }`                                  | Unchanged; this setup does not raise the generated package's runtime floor.                                                                                                                                       | always               |
| `devDependencies`    | Packages from the dependencies table                                         | Merge keyed by package. Error if another feature declares the same package with a different range.                                                                                                                | `typescript.enabled` |

The generated JSON must keep deterministic formatting and key order so snapshots and dry-run comparisons are stable.

## Files and templates

| Target                | Source or content                                                   | Variant condition             | Rendered                                   | Notes                                                                                                              |
| --------------------- | ------------------------------------------------------------------- | ----------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `tsconfig.json`       | Static file `templates/typescript/tsconfig.json` (content below)    | `typescript.enabled === true` | No                                         | Strict compiler configuration including `src/` and `tests/`.                                                       |
| `src/index.ts`        | TypeScript source variant (content below)                           | `typescript.enabled === true` | No                                         | Replaces `src/index.js`.                                                                                           |
| `tests/index.test.ts` | TypeScript test variant (content below)                             | `typescript.enabled === true` | No                                         | Replaces `tests/index.test.js`; imports `../src/index` without an extension.                                       |
| `rollup.config.js`    | Contribution to the shared build configuration, not a TS-owned file | `typescript.enabled === true` | Yes, through the build-config contribution | Replaces the single-config build with esbuild, declaration, and clean-up steps; see shared-document contributions. |
| `README.md`           | Contribution to the generated README scripts and build description  | `typescript.enabled === true` | Yes, through the README contribution       | Adds the `type-check` script and updates the build input/artifact wording.                                         |

### `tsconfig.json`

Generated with `include` covering `src/` and `tests/`:

```json
{
  "compilerOptions": {
    "ignoreDeprecations": "6.0",
    "rootDir": ".",
    "baseUrl": ".",
    "paths": {},
    "target": "ES5",
    "module": "esnext",
    "moduleResolution": "node",
    "useDefineForClassFields": false,
    "allowSyntheticDefaultImports": true,
    "esModuleInterop": true,
    "allowJs": false,
    "noEmit": false,
    "strict": true,
    "noUnusedLocals": true,
    "resolveJsonModule": true,
    "removeComments": false,
    "skipLibCheck": true,
    "types": ["bun"]
  },
  "include": ["src/", "tests/"]
}
```

Notes:

- `"ignoreDeprecations": "6.0"` is retained because the configuration uses three options deprecated in TypeScript 6 and removed in 7.0: `baseUrl` (TS5101), `target: "ES5"`, and `moduleResolution: "node"` (TS5107). This is why the TypeScript range is fixed to `~6.0.3` and must be revisited before TypeScript 7.
- `"types": ["bun"]` requires `@types/bun`; `bun-types` brings Node.js declarations for `node:test` and `node:assert/strict`. Because it lists only `"bun"`, Bun globals are visible to the type-checker in every generated project, including those generated on Node.js.
- `tsc --noEmit` uses this configuration to type-check both `src/` and `tests/`.
- `noEmit: false` is used because `rollup-plugin-dts` uses the TypeScript configuration; the JavaScript build comes from `rollup-plugin-esbuild`, not from `tsc` output.

### `src/index.ts`

```typescript
/**
 * Greets someone.
 *
 * @param name Person or thing to greet. Defaults to `'World'`.
 * @returns Greeting message.
 */
export function sayHi(name = 'World'): string {
  return `Hello, ${name}!`;
}
```

### `tests/index.test.ts`

```typescript
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sayHi } from '../src/index';

test('sayHi greets the default name', () => {
  assert.equal(sayHi(), 'Hello, World!');
});

test('sayHi greets a given name', () => {
  assert.equal(sayHi('Ada'), 'Hello, Ada!');
});
```

### Rollup build contribution

`rollup.config.js` is owned by the build feature/base template, not text-patched by TypeScript. Its structured contribution follows Node.js ESM and declaration steps, keeping the base template's `dist/index.js` output path and sourcemap:

```javascript
import { defineConfig } from 'rollup';
import deletePlugin from 'rollup-plugin-delete';
import declarationsPlugin from 'rollup-plugin-dts';
import esbuildPlugin from 'rollup-plugin-esbuild';

import packageMeta from './package.json' with { type: 'json' };

export default defineConfig([
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/index.js',
      format: 'es',
      sourcemap: true,
    },
    plugins: [deletePlugin({ targets: ['dist/*'] }), esbuildPlugin({ target: 'esnext' })],
    external: [
      ...Object.keys(packageMeta.dependencies || {}),
      ...Object.keys(packageMeta.devDependencies || {}),
      ...Object.keys(packageMeta.peerDependencies || {}),
    ],
  },
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/index.d.ts',
      format: 'es',
    },
    plugins: [declarationsPlugin()],
  },
]);
```

Notes:

- The config produces the `dist/index.js` ESM build and the `dist/index.d.ts` declaration build. CJS output, browser/UMD output, Babel/Terser passes, and `@rollup/plugin-node-resolve`/`@rollup/plugin-commonjs` are omitted because the scaffold is ESM-only with no browser support or runtime dependencies; the `external` list is retained for future dependencies.
- `rollup-plugin-delete` runs first in the JavaScript config and clears `dist/*` before the declaration config runs.
- `rollup-plugin-esbuild` handles transpilation only, so `tsc --noEmit` remains the type-check gate.
- The JSON import attribute `with { type: 'json' }` works on Node.js 20.17+ and Bun. Node.js 20.17 prints an `ExperimentalWarning` for JSON modules during `rollup --config`; the build still succeeds.

### Exactly one winner

- `src/index` is a logical target with two language variants: `src/index.js` (JavaScript, `typescript.enabled === false`) and `src/index.ts` (TypeScript, `typescript.enabled === true`).
- `tests/index` follows the same two-variant rule.
- The variant resolver must select exactly one file for each logical target. Zero or multiple matching variants is a configuration error; the generated tree never contains both `.js` and `.ts` siblings.
- Shared configs (`rollup.config.js`, `README.md`, `package.json`) are produced by merging contributions, never by writing a second copy or patching another feature's file.

## Shared-document contributions

- **package.json:** Keyed contributions for `scripts`, `devDependencies`, `types`, and `exports["."]`. The base template supplies the object; TypeScript contributes entries and overrides the runtime-dependent `test` command. Conflicts fail with an error naming the field or package and both values (for example `Conflicting package.json field "types"` or `Conflicting dependency "typescript"`). `exports["."]` merge must accept the base string target, wrap it as `default`, and place `types` first.
- **.gitignore:** No contribution. The base already ignores `node_modules/`, `dist/`, and coverage output. The generated config uses no incremental build artifacts, so no `*.tsbuildinfo` entry is needed.
- **Git hooks:** No contribution. TypeScript adds no `prepare` step and no hook command.
- **lint-staged:** No contribution. Linting and formatting are separate tool dossiers.
- **Build config:** A structured Rollup contribution that supports multiple config objects. The base supplies the single ESM config; TypeScript sets `input` to `src/index.ts`, adds `deletePlugin({ targets: ['dist/*'] })` and `esbuildPlugin({ target: 'esnext' })`, keeps the base `output`, adds the `external` list, and appends the `rollup-plugin-dts` declaration config. Error if two contributions set different `input` values, if another contribution adds a second TypeScript transpiler or declaration step, if another contribution changes `output`, or if two contributions both clear the output directory. The current base template is a static `rollup.config.js` file; the composable-feature contract must turn it into a mergeable document before this setup is implemented.
- **Test setup:** The test-file variant plus the runtime-dependent `test` script and conditional `tsx` dependency. Node.js uses `node --import tsx --test tests/index.test.ts`; Bun uses `bun test`. Error if another feature takes ownership of the `test` script with a different runner or replaces `node:test`.
- **README:** Contribute to a structured scripts list and build description: add `type-check` (`# type-check with tsc`) and render the build line against `src/index.ts` with declarations in `dist/`. The base README template must expose these as mergeable entries rather than having TypeScript rewrite the file; duplicate script keys are a conflict error naming the key. If the feature contract cannot merge README sections, the base template must make the script list a structured field.

## Relations and ordering

- **Requires:** The core package scaffold and its Rollup build. If a future build dossier replaces Rollup, that dossier must accept a TypeScript transpile-and-declaration contribution or the combination must fail with an actionable conflict.
- **Conflicts:** Another feature that compiles TypeScript itself (for example a Babel/SWC/tsup setup), another declaration bundler, or a replacement test runner without a TypeScript path. No other dossier exists yet.
- **Framework interactions:** React/Vue dossiers will need to extend source extensions (`.tsx`), `jsx` compiler options, and framework-specific type checkers (`vue-tsc` for Vue). Those features should override or extend this setup through the same structured config contributions and consume `typescript.enabled`; they must not duplicate the esbuild/dts steps or compiler dependency.
- **ESLint interaction:** A future ESLint dossier should read `typescript.enabled` and the TypeScript version to select its parser/preset. `typescript-eslint` currently supports TypeScript `<6.1.0`, which is why `typescript` uses the `~6.0.3` tilde range.
- **Husky + lint-staged / Commitlint:** No direct interaction and no hook, `prepare`, or lint-staged contribution from this setup. If wrap-up wants type checking in a pre-commit or pre-push hook, the hook dossier consumes this feature's `scripts.type-check`; Commitlint is unaffected.
- **Prompt order:** `package name` → `typescript.enabled` → `description` → `keywords` → `author` → `package manager` → `install` → `git`. The existing description prompt default changes from a fixed string to a language-derived default; wrap-up must update the spec text for that ordering.
- **Derived values:** Source and test extensions, Rollup input and build steps, README build wording, and `tsx` dependency follow `typescript.enabled`; the `test` command follows the generating runtime; `@types/node` major follows the base package engines.

## Commands and post-install

- No scaffold-time command is added. The command sequence stays `git init` (when enabled) followed by `<manager> install` (when enabled).
- No `prepare` script and no compiler invocation run during generation. `type-check`, `build`, and `test` are available after dependencies are installed.
- Generated scripts:
  - `build`: `rollup --config` (unchanged).
  - `type-check`: `tsc --noEmit`.
  - `test`: `node --import tsx --test tests/index.test.ts` for Node.js-generated projects; `bun test` for Bun-generated projects.
- Next-step output should include `<manager> run type-check` alongside build and test when TypeScript is enabled. This is a CLI output change deferred to wrap-up.
- If install is declined, files are still written and the scripts fail with the package manager's missing-binary error until dependencies are installed; the generated README documents the install command.
- If Git is declined or unavailable, nothing changes: there are no hooks or prepare steps, and `dist/` is already ignored.
- Dry-run lists the same files and the same commands; it must not spawn `tsc`, `rollup`, `esbuild`, or `tsx`.

## Edge cases

- **`--yes`, explicit flags, and non-TTY:** `--yes` alone yields JavaScript (`typescript.enabled = false`) and `A JavaScript package.` as the description, preserving current output. `--typescript --yes` yields TypeScript and, without `--description`, `A TypeScript package.`. `--no-typescript` forces JavaScript. Conflicting `--typescript` and `--no-typescript` is an error. A non-TTY run without `--yes` still fails with the existing actionable message; a non-TTY run with `--yes` and `--typescript` works with no prompts.
- **Dependencies not installed:** Generated files remain valid; running build, type-check, or tests fails until install runs. `tsx` is only contributed for Node.js-generated projects; Bun projects use `bun test` without it.
- **Git declined or unavailable:** No effect; no hooks, no prepare script, no extra ignore entries needed.
- **Module system and package manager differences:** ESM only (`"type": "module"`), extensionless relative imports in source/tests. The copied `tsconfig.json` uses `module: "esnext"`, `moduleResolution: "node"`, `target: "ES5"`, and `"ignoreDeprecations": "6.0"`; the actual JavaScript output is produced by `rollup-plugin-esbuild` with `target: 'esnext'`, so the bundle stays modern ESM. npm, pnpm, yarn, and Bun all resolve local binaries through their script runner. Node test invocation uses an explicit file path (no shell glob), so it works on every platform.
- **Conflicting or missing features:** A future non-Rollup build, alternate TypeScript transpiler, or alternate declaration bundler must declare how it composes with this setup or produce a merge conflict at generation time. TypeScript `7.x` or `6.1+` must not be substituted while the copied config uses `"ignoreDeprecations": "6.0"` and tools require `<6.1.0`.
- **Base engine changes:** If the base template raises `engines.node`, wrap-up must bump `@types/node` to the matching major line and review whether Node's native type stripping can replace `tsx` (only when the floor is Node.js 22.18+).

## Acceptance criteria

- **Minimal generated project:** `create-js-pkg demo --typescript --yes --no-install --no-git` creates `.gitignore`, `LICENSE`, `README.md`, `package.json`, `rollup.config.js`, `tsconfig.json`, `src/index.ts`, and `tests/index.test.ts`, with no `src/index.js`, `tests/index.test.js`, or `tsconfig.build.json`. `package.json` has `scripts.type-check` set to `tsc --noEmit`, the runtime-appropriate `scripts.test`, `types`, conditional `exports["."]`, and the exact dependency ranges above (`typescript` `~6.0.3`); `README.md` documents `type-check`; `rollup.config.js` contains `rollup-plugin-delete`, `rollup-plugin-esbuild`, and `rollup-plugin-dts` steps with `dist/index.d.ts` output.
- **Default stays unchanged:** `create-js-pkg demo --yes --no-install --no-git` produces exactly the current vanilla JavaScript tree, scripts, and `package.json`, and `--no-typescript` does the same.
- **Generated project works:** After `bun install` (or the selected manager's install), `bun run type-check`, `bun run build`, and `bun test` pass on Bun; `npm run type-check`, `npm run build`, and `npm test` pass on Node.js. Build output contains `dist/index.js`, `dist/index.js.map`, and `dist/index.d.ts`; `dist/index.js` still exports `sayHi` and imports cleanly on Node.js and Bun. `tsconfig.json` includes `["src/", "tests/"]`.
- **Combined with related features:** Shared-document merges preserve other features' scripts, dependencies, README entries, and Rollup steps. Conflicts in `types`, `exports["."]`, `test`, `input`, TypeScript transpiler/declaration ownership, output directory cleanup, or dependency versions throw the documented error instead of silently overwriting. A TypeScript + ESLint/framework combination consumes `typescript.enabled` without duplicating compiler config.
- **Dry-run output:** `--dry-run --typescript` lists `tsconfig.json`, `src/index.ts`, `tests/index.test.ts`, and the existing files, with the normal commands (`git init`, `<manager> install`), writes nothing, and spawns nothing. `--typescript` with `--yes` and `--no-install --no-git` produces a plan with no commands.
- **Automated tests:** Unit tests cover the prompt default, `--typescript`, `--no-typescript`, conflicting flags, `--yes` default and TypeScript variant, description default derivation, non-TTY behavior, rendered `tsconfig.json`, Rollup contribution, package.json fields/scripts/exports, README contribution, Node vs Bun test command, conditional `tsx`, and variant-winner errors. Shared-merge tests cover success and every conflict message. Integration tests generate both JavaScript and TypeScript projects for both runtimes, assert file trees and contents, and run type-check, build, and tests for the TypeScript output.

## Open questions

None. The configuration, the `~6.0.3` TypeScript pin, the default-off prompt, and the `tsx` test loader are resolved with the rationale above.

## Wrap-up handoff

- **Shared wiring or registry edits deferred to wrap-up:**
  - Add the TypeScript feature descriptor, templates, and mirrored tests at the contract-defined paths; this session adds only this dossier.
  - Register `--typescript` / `--no-typescript` in `src/args.ts` and `HELP_TEXT`, including the conflicting-flags error; update `README.md` options and examples. Detect the conflict from raw argv (as `readValueOptions` does) because `cac` collapses the pair into a boolean and `--no-typescript --typescript` yields `[false, true]`.
  - Insert the `typescript.enabled` prompt after package name and derive the description default; update `src/scaffold/prompts.ts`, `src/scaffold/config.ts`, and authored specs accordingly.
  - Add structured merge support for `package.json` (`types`, `exports["."]`, scripts, dependencies), the multi-config Rollup build contribution, README scripts, and variant selection for `src/index` and `tests/index`; migrate `templates/vanilla-js/` to the variant/tag layout.
  - Override `testCommand` for TypeScript in the scaffold config, include `type-check` in next-step output, and expose `typescript.enabled` and source extension to later feature dossiers.
  - Update `.agents/context/architecture.md`, `docs/architecture.md`, `docs/specs/`, and README once implemented; keep this dossier linked from the tooling docs.
- **Cross-tool reconciliation needed:**
  - ESLint/Prettier: select TypeScript parser/preset only when `typescript.enabled`, reuse the `~6.0.3` `typescript` dependency range, and avoid a conflicting `type-check` script.
  - Husky/lint-staged: decide whether hooks run `type-check`; do not add hook wiring inside the TypeScript feature.
  - React/Vue: extend source extensions and compiler options; Vue needs a `vue-tsc` type-check variant rather than editing `tsc --noEmit` silently.
  - Future build setup: define how an alternate bundler consumes the TypeScript transpile-and-declaration steps instead of Rollup.
  - Base template engines: if Node.js is raised to 22.18+, update `@types/node` and evaluate dropping `tsx`; otherwise keep `tsx` for Node.js tests.
  - TypeScript upgrade: wait for tools to accept `6.1+` and replace the deprecated config options (`baseUrl`, `moduleResolution: "node"`, `target: "ES5"`, and `"ignoreDeprecations": "6.0"`) before changing `~6.0.3`; recheck `rollup-plugin-dts` and the build plugins when moving to TypeScript 7.
- **Blockers:**
  - No accepted composable-feature contract exists yet: specs [0001](../specs/0001-scaffolding-mvp.md) and [0002](../specs/0002-guided-prompts.md) and ADRs [0001](../adr/0001-scaffolding-architecture.md)–[0003](../adr/0003-guided-prompts-and-git-identity.md) describe one fixed `vanilla-js` template. Implementation must wait for that contract and stays `designed` until then.
- **Suggested atomic commits:**
  1. `docs(tooling): design TypeScript tool setup`
  2. `feat(tools): add TypeScript feature descriptor and templates` (with mirrored tests)
  3. `feat(scaffold): support shared document contributions and file variants` (with merge and variant tests)
  4. `feat(cli): add TypeScript flag and prompt` (with args, prompt, and non-TTY tests)
  5. `feat(scaffold): merge TypeScript package, build, and README contributions` (with generated-output integration tests)
  6. `docs: document the TypeScript setup` (README, architecture map, spec updates, dossier status)
