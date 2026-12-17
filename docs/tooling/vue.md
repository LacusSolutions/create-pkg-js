# Vue setup

- **Slug:** `vue`
- **Status:** `designed`
- **Kind:** framework
- **Requires:** none (composes with the base package scaffold and optionally [`typescript`](./typescript.md) and [`eslint`](./eslint.md))
- **Conflicts with:** [`react`](./react.md), a future `vue2` feature, and any other feature that owns the `.vue` SFC source/usage slot or the build tool
- **Last verified:** 2026-12-17

## Purpose

Selecting this setup turns the generated package into a Vue 3 library package that can export Single-File Components (SFCs) and composables:

- The sample exports a `useGreeting` composable (`src/greeting.js` or `src/greeting.ts`) and a `SayHi` SFC (`src/SayHi.vue`) from the package entry (`src/index.js` or `src/index.ts`). The SFC renders a greeting computed by the composable, replacing the vanilla `sayHi` function.
- `package.json` declares `vue` as a peer dependency with the fixed range `^3.4.0`, adds `vue` as a matching dev dependency, and adds Vite and `@vitejs/plugin-vue` for building the library.
- Vite library mode (`vite build`) replaces the base Rollup build for Vue packages. `vite.config.js` compiles `.vue` SFCs, builds `dist/index.js` with a sourcemap as ESM, and externalizes `vue`. Vue packages do not generate `rollup.config.js` and do not declare `rollup`.
- With TypeScript, `type-check` becomes `vue-tsc --noEmit` (replacing `tsc --noEmit`), `src/SayHi.vue` uses `<script setup lang="ts">`, and `unplugin-dts` bundles declarations into a single `dist/index.d.ts` during the Vite build.
- With ESLint, the ESLint setup derives the `vue` preset automatically (`anyConfig.vue()`).
- The base `node:test` / `bun test` test setup is kept unchanged. Because those runners cannot load `.vue` files, the generated tests import the `greeting` module directly and cover `useGreeting`; testing SFCs requires a Vue-aware test runner (for example Vitest with `@vitejs/plugin-vue`) and is deferred to a future test-framework feature.

When this setup is not selected, the generated project is byte-for-byte identical to the output without it.

Out of scope: Vue 2 (`vue2`), Nuxt, VitePress, SSR app scaffolding, dev servers or HMR configuration, CSS/styling solutions or `<style>` block handling, Vue Router, Pinia, `@vue/test-utils`, jsdom/browser test environments, `@vue/tsconfig`, a min-Vue-version prompt, a test-framework replacement (Vitest etc.), browser-specific build outputs (UMD/IIFE/CJS), and type-checking or bundling during scaffolding. The generated library stays ESM-only and externalizes Vue for the consumer's bundler.

No runtime modules are added in this session because the composable-feature contract does not exist yet. This dossier is the implementation handoff for that contract.

## References

Official documentation and package metadata checked on 2026-12-17:

- [Vue Tooling guide](https://vuejs.org/guide/scaling-up/tooling.html) — Vite is the recommended build tool for Vue; `@vue/compiler-sfc` is bundled by `vue` and exposed through `vue/compiler-sfc`; `vue-tsc` performs command-line type checking and `.d.ts` generation for SFCs; `eslint-plugin-vue` is the official lint plugin.
- [Vue Testing guide](https://vuejs.org/guide/scaling-up/testing.html) — Vitest is the recommended unit/component test runner for Vue projects; `@vue/test-utils` is the official mounting library. This setup does not select a test runner (deferred).
- [Using Vue with TypeScript](https://vuejs.org/guide/typescript/overview.html) — `vue-tsc` is a `tsc` wrapper that understands `.vue` files; TypeScript type-based `defineProps` is used in `lang="ts"` SFCs.
- [Vue Style Guide — single-file component filename casing](https://vuejs.org/style-guide/rules-essential.html#single-file-component-filename-casing) — PascalCase names such as `SayHi.vue` are recommended for SFCs.
- [Vite Library Mode](https://vite.dev/guide/build.html#library-mode) — `build.lib` with `rolldownOptions.external` externalizes peer dependencies such as `vue`; Vite 8 uses `rolldownOptions` for Rollup/Rolldown options.
- [`@vitejs/plugin-vue`](https://github.com/vitejs/vite-plugin-vue/tree/main/packages/plugin-vue#readme) — official Vite plugin that compiles Vue 3 SFCs.
- [`vue-tsc`](https://github.com/vuejs/language-tools/tree/master/packages/tsc) — `vue-tsc --noEmit` for type checking; requires TypeScript `>=5.0.0`.
- [`unplugin-dts`](https://github.com/qmhc/unplugin-dts#readme) and its [usage](https://github.com/qmhc/unplugin-dts/blob/main/docs/en/usage.md), [options](https://github.com/qmhc/unplugin-dts/blob/main/docs/en/options.md), and [FAQ](https://github.com/qmhc/unplugin-dts/blob/main/docs/en/faq.md) — `unplugin-dts/vite` generates declarations from `.ts(x)` and `.vue`; `processor: 'vue'` selects the Vue processor and requires the peer `@vue/language-core`; `bundleTypes: true` rolls all declarations into one file per entry using `@microsoft/api-extractor`. The README now recommends `unplugin-dts` over the older `vite-plugin-dts` wrapper.
- [`@vue/tsconfig`](https://github.com/vuejs/tsconfig) — not used; the TypeScript dossier's `tsconfig.json` passed both `vue-tsc` and `unplugin-dts` unchanged.
- [Vue server renderer](https://vuejs.org/guide/scaling-up/ssr.html) — `createSSRApp` from `vue` and `renderToString` from `vue/server-renderer` render the built component to HTML without a DOM; used to verify the built bundle and available for future SFC tests.
- [`eslint-config-any`](https://github.com/LacusSolutions/eslint-config-any) — its `vue` preset bundles `eslint-plugin-vue` and `vue-eslint-parser`; see [`eslint`](./eslint.md).

Versions verified against the npm registry on 2026-12-17 and in throwaway generated-like projects on Node.js 26.15.0 and Bun 1.4.5 (JavaScript Vue and TypeScript Vue builds, composable tests on Node/`tsx` and Bun, and SSR rendering of the built bundle; the Vue sample was also checked against Vue `3.4.38`):

| Package                     | Version checked       | Notes                                                                                                                                                                                                                                      |
| --------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `vue`                       | `3.5.47`              | Latest stable (`latest` tag). `^3.4.0` resolves this version; `3.4.38` is the latest 3.4 patch. `3.6.0-rc.19` is the current RC and is not targeted. Bundles `@vue/compiler-sfc` and exports `vue/server-renderer` and `vue/compiler-sfc`. |
| `vite`                      | `8.4.4`               | Latest stable. Builds Vue library mode via `build.lib` + `rolldownOptions.external`. Engines `node ^20.19.0 \|\| >=22.12.0`. Previous stable major is `7.3.8` (same Node floor).                                                           |
| `@vitejs/plugin-vue`        | `6.1.1`               | Latest stable. Peers `vue ^3.2.25 \|\| ^3.6.0-rc.15`, `vite ^5 \|\| ^6 \|\| ^7 \|\| ^8`; engines `node ^20.19.0 \|\| >=22.12.0`.                                                                                                           |
| `vue-tsc`                   | `3.4.2`               | Latest stable. Peer `typescript >=5.0.0`; verified with `typescript ~6.0.3`. Depends on `@vue/language-core 3.4.2` and `@volar/typescript 2.4.33`.                                                                                         |
| `unplugin-dts`              | `1.1.2`               | Latest stable; Vite plugin path `unplugin-dts/vite`. Peer (`@vue/language-core ^3.1.5`) and `@microsoft/api-extractor >=7` are needed for the Vue processor and `bundleTypes`. Docs state Node.js `>=20`.                                  |
| `@vue/language-core`        | `3.4.2`               | Latest stable; explicit peer dependency for `unplugin-dts`'s Vue processor; matches `vue-tsc`'s dependency line.                                                                                                                           |
| `@microsoft/api-extractor`  | `7.61.1`              | Latest stable; required peer for `unplugin-dts` `bundleTypes: true`. Engines `node >=20.9.0`; depends on `typescript 6.0.3` internally for analysis.                                                                                       |
| `typescript`                | `~6.0.3`              | Reused unchanged from the [`typescript`](./typescript.md) dossier. Satisfies `vue-tsc`'s `>=5.0.0` peer and `unplugin-dts`'s `>=4` peer.                                                                                                   |
| `tsx`                       | `^4.23.16`            | Reused from the TypeScript dossier for Node.js tests importing the TypeScript composable module.                                                                                                                                           |
| `@types/bun`, `@types/node` | `^1.4.5`, `^20.19.43` | Reused unchanged from the TypeScript dossier for the unchanged `tsconfig.json`.                                                                                                                                                            |
| `rollup`                    | not added             | Base template dependency suppressed for Vue packages; Vite replaces the Rollup build.                                                                                                                                                      |

Compatibility constraints:

- **Vue range is fixed:** `vue` is a peer dependency with `^3.4.0` and a dev dependency with `^3.4.0` (resolving the latest 3.x patch, currently `3.5.47`). There is no version prompt or `--vue-min-version` flag (user decision). `^3.4.0` accepts every 3.4+ minor up to `<4.0.0`, including Vue 3.6 stable once released; pre-releases are not matched. The sample uses only APIs available in 3.4: `<script setup>`, runtime or type-based `defineProps` (type-based props are stable from 3.3), `computed`, and `ComputedRef`.
- **Vite replaces Rollup:** Vue packages build with Vite 8 library mode and do not generate `rollup.config.js`, do not declare `rollup`, and do not apply the TypeScript dossier's Rollup plugins/dependencies. Vite build output is ESM `dist/index.js` with a sourcemap. `vue` is external, never bundled.
- **TypeScript declarations:** With TypeScript, `unplugin-dts/vite` uses `processor: 'vue'` and `bundleTypes: true` to emit a single `dist/index.d.ts` alongside `dist/index.js` and `dist/index.js.map`. `@microsoft/api-extractor` and `@vue/language-core` are required peers. The bundled declaration imports Vue types (`ComputedRef`, `DefineComponent`, etc.) from `vue` and declares both `SayHi` and `useGreeting`; a consumer `tsc --noEmit` with `moduleResolution: "bundler"` resolves both exports.
- **Type-check command:** `vue-tsc --noEmit` replaces `tsc --noEmit` when Vue and TypeScript are both enabled, because plain `tsc` cannot resolve `./SayHi.vue`. The TypeScript dossier's `tsconfig.json` is used unchanged (no `@vue/tsconfig`, no `.vue` shim, no `tsconfig.build.json`); `vue-tsc --noEmit` and `unplugin-dts` both passed with it, including `include: ["src/", "tests/"]`.
- **Tests stay on the base runners:** The generated package keeps the base test script (`node --test tests/index.test.js`, `node --import tsx --test tests/index.test.ts`, or `bun test`). Neither Node's test runner (even with `tsx`) nor `bun test` compiles `.vue` files, so generated tests import `../src/greeting.js` / `../src/greeting` and test `useGreeting` only. SFC unit tests are deferred to a future test-framework dossier. The built bundle was verified to render `SayHi` through `vue/server-renderer` on Node.js and Bun.
- **Engine floor divergence:** Vite 8 and `@vitejs/plugin-vue` require `node ^20.19.0 || >=22.12.0`, while the generated template declares `engines.node >=20.17.0` and `engines.bun >=1.1.0`. This feature leaves generated `engines` unchanged (same pattern as the ESLint dossier's `node >=22` divergence); wrap-up decides whether to raise the base engine floor. Bun 1.4.5 ran Vite 8 builds successfully.
- **No `@vue/compiler-sfc` dependency:** It is bundled with `vue` and proxied at `vue/compiler-sfc`; declaring it separately is unnecessary and risks version drift from the runtime.
- **No `@vue/tsconfig`:** The existing TypeScript config works unchanged; avoiding it keeps the dependency surface smaller and does not add another Vue/TypeScript version constraint.
- **No Vitest or other test framework:** Test-framework selection is out of scope for this dossier (user decision). Vite is added only for the library build; a future test framework feature can reuse Vite's `@vitejs/plugin-vue` configuration for SFC tests.
- **Sourcemap and output:** `vite.config.js` sets `build.lib.formats: ['es']`, `fileName: 'index'`, `build.sourcemap: true`, and `build.rolldownOptions.external: ['vue']`. Vite empties `dist/` before building, so the `unplugin-dts` bundle runs after JS emission and leaves `dist/index.js`, `dist/index.js.map`, and (with TypeScript) `dist/index.d.ts`.

## Prompts

| Id            | Type    | Message                                                                           | Options / default | Shown when                                                                                                                          | `--yes` value | Flag                 |
| ------------- | ------- | --------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------- |
| `vue.enabled` | confirm | `Use Vue?` (the word `Vue` is emphasized with the existing bold-cyan field style) | default `false`   | interactive, without `--yes`, when neither `--vue` nor `--no-vue` is given, no `--vue-min-version` exists, and React is not enabled | `false`       | `--vue` / `--no-vue` |

- **Prompt order:** proposed `package name` → `typescript.enabled` → `react.enabled` → `react.minVersion` → `vue.enabled` → `eslint.enabled` → `eslint.preset` → `description` → `keywords` → `author` → `package manager` → `install` → `git`. When React is enabled, the Vue prompt is not shown and `vue.enabled` is derived as `false`; a flag combination that enables both is an error. Wrap-up reconciles framework prompt ordering and the exact conflict message.
- **No version prompt:** the supported Vue range is fixed at `^3.4.0` (user decision), so the peer range, dev range, and README requirement never vary.
- **No other questions:** Vite, `@vitejs/plugin-vue`, the SFC sample, declaration bundling, and the ESLint preset are all derived from `vue.enabled` and `typescript.enabled`. Test frameworks are intentionally not asked here.
- **Default false / `--yes` unchanged:** `--yes` alone preserves the current default scaffold; `--vue --yes` yields JavaScript Vue; `--typescript --vue --yes` yields TypeScript Vue.
- **Flag rules:** no short aliases. Passing both `--vue` and `--no-vue` is an error (`Conflicting options: --vue and --no-vue`), not last-one-wins. Both forms take no value. Combining `--vue` with `--react` or `--react-min-version` is a feature conflict (proposed message `Conflicting features: --react and --vue` / `Conflicting features: --react-min-version and --vue`; exact wording is reconciled with [`react`](./react.md) in wrap-up). `--vue` with `--eslint` derives the ESLint preset `vue`; an explicit incompatible `--eslint-config <preset>` fails with the ESLint dossier's `Conflicting ESLint preset "<preset>" with feature "vue"`.
- **No derived description change:** the description default continues to follow `typescript.enabled` only (`A TypeScript package.` vs `A JavaScript package.`); Vue adds no description variant. `--description` still wins.

## Package changes

### Dependencies

| Package                    | Range     | Field              | Reason                                                                                                                                                                      | Condition                           |
| -------------------------- | --------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `vue`                      | `^3.4.0`  | `peerDependencies` | Runtime peer required by consumers of the exported SFC and composable; the library externalizes Vue and does not bundle it.                                                 | `vue.enabled`                       |
| `vue`                      | `^3.4.0`  | `devDependencies`  | Local Vue for SFC compilation, type checking, declaration generation, and tests; resolves the latest 3.x patch (currently `3.5.47`).                                        | `vue.enabled`                       |
| `vite`                     | `^8.4.4`  | `devDependencies`  | Library bundler in library mode; replaces Rollup for Vue packages. Requires `@vitejs/plugin-vue` to compile `.vue` files.                                                   | `vue.enabled`                       |
| `@vitejs/plugin-vue`       | `^6.1.1`  | `devDependencies`  | Official Vite plugin that compiles Vue 3 SFCs. Peers `vue ^3.2.25` and `vite ^5–^8` are satisfied.                                                                          | `vue.enabled`                       |
| `vue-tsc`                  | `^3.4.2`  | `devDependencies`  | Vue-aware TypeScript CLI used by the `type-check` script; plain `tsc` cannot resolve `.vue` imports. Peer `typescript >=5.0.0` satisfied by `~6.0.3`.                       | `vue.enabled && typescript.enabled` |
| `unplugin-dts`             | `^1.1.2`  | `devDependencies`  | Vite plugin (`unplugin-dts/vite`) that emits and bundles declarations for `.ts` and `.vue` into one `dist/index.d.ts` using the Vue processor and `bundleTypes: true`.      | `vue.enabled && typescript.enabled` |
| `@vue/language-core`       | `^3.4.2`  | `devDependencies`  | Required peer of `unplugin-dts` when processing Vue SFCs (`processor: 'vue'`). Matches `vue-tsc`'s dependency line so the version collapses to one entry.                   | `vue.enabled && typescript.enabled` |
| `@microsoft/api-extractor` | `^7.61.1` | `devDependencies`  | Required peer for `unplugin-dts`'s `bundleTypes: true`, which rolls all declarations into the single `dist/index.d.ts`. Bundles TypeScript `6.0.3` internally for analysis. | `vue.enabled && typescript.enabled` |

Not declared:

- `rollup`, `rollup-plugin-esbuild`, `rollup-plugin-dts`, `rollup-plugin-delete`, and `esbuild`: suppressed for Vue packages because Vite replaces the Rollup build (including the TypeScript dossier's Rollup contributions).
- `@vue/compiler-sfc`: bundled with `vue` and proxied through `vue/compiler-sfc`.
- `@vue/tsconfig`: unnecessary; the TypeScript dossier's `tsconfig.json` works unchanged with `vue-tsc` and `unplugin-dts`.
- `vitest`, `@vue/test-utils`, `jsdom`: no test framework is selected in this dossier; test frameworks are handled by a later feature.
- `vue-tsc`/`unplugin-dts`/`@vue/language-core`/`@microsoft/api-extractor` in JavaScript-only Vue projects: these are type-checking/declaration dependencies.
- CSS preprocessors (`sass`, `less`, etc.) or styling tools: CSS/styling is out of scope.

Reused from other dossiers without duplication:

- `typescript ~6.0.3`, `@types/bun`, `@types/node` from [`typescript`](./typescript.md) when TypeScript is enabled.
- `tsx ^4.23.16` from [`typescript`](./typescript.md) only for Node.js TypeScript projects (tests stay on `node:test`).
- `eslint` / `eslint-config-any` from [`eslint`](./eslint.md); `eslint-config-any` already bundles `eslint-plugin-vue` and `vue-eslint-parser`.

### package.json fields and scripts

| Field or script                                     | Value                                                                                                                                 | Merge rule                                                                                                                                                                                                                                                                              | Condition                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `peerDependencies.vue`                              | `^3.4.0`                                                                                                                              | Add `peerDependencies` keyed by package. Error if another feature declares `vue` as a peer with a different range (`Conflicting peer dependency "vue"`).                                                                                                                                | `vue.enabled`                       |
| `devDependencies`                                   | Packages and ranges from the tables above                                                                                             | Merge keyed by `(field, package)`. Error if another feature declares the same package with a different range (for example `Conflicting dependency "vue"` or `Conflicting dependency "typescript"`). Identical ranges (`typescript`, `tsx`, `@vue/language-core`) collapse to one entry. | `vue.enabled`                       |
| `scripts.build`                                     | `"vite build"`                                                                                                                        | Replace the base `"rollup --config"` (and suppress the TypeScript dossier's Rollup build). Error if another feature defines a different build command (`Conflicting package.json field "scripts.build"`).                                                                               | `vue.enabled`                       |
| `scripts.type-check`                                | `"vue-tsc --noEmit"`                                                                                                                  | Replaces `"tsc --noEmit"` from the TypeScript dossier when both are enabled. Error if another feature defines a different `type-check` command (`Conflicting package.json field "scripts.type-check"`). Absent when TypeScript is disabled.                                             | `vue.enabled && typescript.enabled` |
| `scripts.test`                                      | Unchanged from base (`node --test ...` / `bun test`) or from TypeScript (`node --import tsx --test tests/index.test.ts` / `bun test`) | Vue does not own the test runner or `scripts.test`. Error only if another feature replaces the runner in an incompatible way with Vue's `.js`/`.ts` test variants; a future test-framework feature may adapt it.                                                                        | always                              |
| `main`, `module`, `files`, `engines`                | Unchanged                                                                                                                             | Vite still emits `dist/index.js`; `files: ["dist"]` covers the map and declarations; Vue does not raise the generated runtime floor.                                                                                                                                                    | always                              |
| `types`, `exports["."]`                             | From the TypeScript dossier (`"./dist/index.d.ts"`, `{ "types": "./dist/index.d.ts", "default": "./dist/index.js" }`)                 | Unchanged when Vue and TypeScript are enabled; `unplugin-dts` emits the single `dist/index.d.ts` at that path. Error if another feature changes the `types` target.                                                                                                                     | `vue.enabled && typescript.enabled` |
| Base `rollup` dev dependency and `rollup.config.js` | Suppressed                                                                                                                            | Vue is the build provider for the generated package: neither `rollup.config.js` nor `devDependencies.rollup` is emitted, and TypeScript's Rollup-only dependencies/config are not applied. See [Shared-document contributions](#shared-document-contributions).                         | `vue.enabled`                       |

The generated JSON must keep deterministic formatting and key order so snapshots and dry-run comparisons are stable.

## Files and templates

| Target                | Source or content                                                                                             | Variant condition                                           | Rendered                             | Notes                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------- |
| `vite.config.js`      | Two variants: JavaScript (below) and TypeScript with `unplugin-dts/vite` (below)                              | `vue.enabled`; TypeScript variant when `typescript.enabled` | No                                   | Replaces `rollup.config.js`; Vue owns the build config.                                  |
| `src/index.js`        | JavaScript entry re-exporting `SayHi` and `useGreeting` (below)                                               | `vue.enabled && !typescript.enabled`                        | No                                   | Replaces the vanilla source entry.                                                       |
| `src/index.ts`        | TypeScript entry re-exporting `SayHi` and `useGreeting` (below)                                               | `vue.enabled && typescript.enabled`                         | No                                   | Replaces the TypeScript vanilla source entry.                                            |
| `src/greeting.js`     | JavaScript `useGreeting` composable (below)                                                                   | `vue.enabled && !typescript.enabled`                        | No                                   | Tests import this module directly; it does not load `.vue`.                              |
| `src/greeting.ts`     | TypeScript `useGreeting` composable (below)                                                                   | `vue.enabled && typescript.enabled`                         | No                                   | Same role as the JavaScript variant.                                                     |
| `src/SayHi.vue`       | Two SFC variants: JavaScript `<script setup>` or TypeScript `<script setup lang="ts">` (below)                | `vue.enabled`; content variant by `typescript.enabled`      | No                                   | PascalCase SFC per Vue style guide; default export re-exported as `SayHi`.               |
| `tests/index.test.js` | Vue JavaScript test variant covering `useGreeting` (below)                                                    | `vue.enabled && !typescript.enabled`                        | No                                   | Replaces the base `tests/index.test.js` content (which tests `sayHi`).                   |
| `tests/index.test.ts` | Vue TypeScript test variant covering `useGreeting` (below)                                                    | `vue.enabled && typescript.enabled`                         | No                                   | Replaces the TypeScript dossier's `tests/index.test.ts` content.                         |
| `tsconfig.json`       | No contribution; TypeScript-owned file stays as contributed by the TypeScript dossier                         | `vue.enabled && typescript.enabled`                         | No                                   | `vue-tsc` and `unplugin-dts` read it unchanged.                                          |
| `README.md`           | Structured contributions: requirements bullet, Vue usage snippet, build/type-check script entries and wording | `vue.enabled`                                               | Yes, through the README contribution | Never text-patched; see [Shared-document contributions](#shared-document-contributions). |
| `eslint.config.mjs`   | Contribution is the derived preset `vue`; the file remains ESLint-owned                                       | `vue.enabled && eslint.enabled`                             | No (ESLint feature renders)          | Vue does not write or patch `eslint.config.mjs`; see Relations.                          |

For targets with variants, exactly one template wins per logical target:

- `src/index` has the language variants `.js` (JavaScript Vue) and `.ts` (TypeScript Vue), selected by the closed pair (`vue.enabled === true`, `typescript.enabled`). Zero or multiple matches is a configuration error; the generated tree never contains both siblings.
- `src/greeting` follows the same `.js`/`.ts` pair and always matches the selected entry variant.
- `src/SayHi.vue` is a single target with two content variants (runtime `defineProps` for JavaScript, type-based `defineProps` + `lang="ts"` for TypeScript), selected only by `typescript.enabled` when Vue is enabled. Zero or multiple matches is an error.
- `tests/index.test` follows the same language pair as `src/index`, and Vue replaces the base/TypeScript test content when `vue.enabled`. Exactly one test template wins.
- Build config: exactly one build provider wins. `vite.config.js` is selected when `vue.enabled`; `rollup.config.js` (base and TypeScript) is selected when `vue.enabled === false`. Both being contributed is an error (`Conflicting build provider: Vite and Rollup`).

### `vite.config.js` — JavaScript variant

```javascript
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: 'src/index.js',
      formats: ['es'],
      fileName: 'index',
    },
    rolldownOptions: {
      external: ['vue'],
    },
    sourcemap: true,
  },
});
```

### `vite.config.js` — TypeScript variant

```javascript
import vue from '@vitejs/plugin-vue';
import dts from 'unplugin-dts/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue(), dts({ processor: 'vue', bundleTypes: true })],
  build: {
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: 'index',
    },
    rolldownOptions: {
      external: ['vue'],
    },
    sourcemap: true,
  },
});
```

- `external: ['vue']` keeps the runtime out of the bundle; the emitted `dist/index.js` imports `vue` as an external module. If a package later imports Vue subpaths such as `vue/server-renderer`, add them to `external` (exact-match list).
- The TypeScript variant's `dts` plugin generates and bundles declarations into `dist/index.d.ts` from the `src/index.ts` entry; the plugin's `insertTypesEntry` resolves the output path from `package.json#types`.
- `build.lib.fileName: 'index'` with `formats: ['es']` writes `dist/index.js`; `sourcemap: true` writes `dist/index.js.map`. Vite empties `dist/` first.
- No `<style>` block is generated in the sample, so the build emits no CSS asset.

### `src/index.js`

```javascript
export { default as SayHi } from './SayHi.vue';
export { useGreeting } from './greeting.js';
```

### `src/index.ts`

```typescript
export { default as SayHi } from './SayHi.vue';
export { useGreeting } from './greeting';
```

### `src/greeting.js`

```javascript
import { computed } from 'vue';

/**
 * Builds a greeting for a name.
 *
 * @param {string} [name='World'] Person or thing to greet. Default is `'World'`
 * @returns {import('vue').ComputedRef<string>} Reactive greeting message.
 */
export function useGreeting(name = 'World') {
  return computed(() => `Hello, ${name}!`);
}
```

### `src/greeting.ts`

```typescript
import { computed, type ComputedRef } from 'vue';

/**
 * Builds a greeting for a name.
 *
 * @param name Person or thing to greet. Defaults to `'World'`.
 * @returns Reactive greeting message.
 */
export function useGreeting(name = 'World'): ComputedRef<string> {
  return computed(() => `Hello, ${name}!`);
}
```

### `src/SayHi.vue` — JavaScript variant

```vue
<script setup>
import { useGreeting } from './greeting.js';

const props = defineProps({
  name: {
    type: String,
    default: 'World',
  },
});
</script>

<template>
  <span>{{ useGreeting(props.name) }}</span>
</template>
```

### `src/SayHi.vue` — TypeScript variant

```vue
<script setup lang="ts">
import { useGreeting } from './greeting';

const props = defineProps<{ name?: string }>();
</script>

<template>
  <span>{{ useGreeting(props.name) }}</span>
</template>
```

- The template compiler wraps the returned ref with `unref` in the interpolation, so `useGreeting(props.name)` renders the greeting string. When `name` is omitted, the composable's default `'World'` applies.
- The TypeScript component relies on the composable's default parameter rather than `withDefaults`; `defineProps<{ name?: string }>()` is type-only and produces the runtime props in the declaration bundle.
- The sample uses only Vue 3.4-compatible APIs (no 3.5-only reactive props destructure or `useTemplateRef`).

### `tests/index.test.js`

```javascript
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { useGreeting } from '../src/greeting.js';

test('useGreeting builds the default greeting', () => {
  assert.equal(useGreeting().value, 'Hello, World!');
});

test('useGreeting builds a given greeting', () => {
  assert.equal(useGreeting('Ada').value, 'Hello, Ada!');
});
```

### `tests/index.test.ts`

```typescript
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { useGreeting } from '../src/greeting';

test('useGreeting builds the default greeting', () => {
  assert.equal(useGreeting().value, 'Hello, World!');
});

test('useGreeting builds a given greeting', () => {
  assert.equal(useGreeting('Ada').value, 'Hello, Ada!');
});
```

- These tests deliberately import the `greeting` module rather than the package entry: the base `node:test`/`bun test` runners cannot load `.vue` files, and importing `src/index.*` would pull in `SayHi.vue`. The composable import exercises Vue reactivity (`computed`) through the installed `vue` package on both runtimes.
- SFC coverage is deferred to the future test-framework feature; the verified acceptance path builds the package and renders `SayHi` from `dist/index.js` with `vue/server-renderer`.

## Shared-document contributions

- **package.json:** Keyed contributions for `peerDependencies.vue`, `devDependencies` (`vue`, `vite`, `@vitejs/plugin-vue`, and conditionally `vue-tsc`, `unplugin-dts`, `@vue/language-core`, `@microsoft/api-extractor`), `scripts.build`, and conditionally `scripts.type-check`. Vue also requires **suppression/replacement contributions**: when `vue.enabled`, the base `rollup` dev dependency and `rollup.config.js` are omitted, and the TypeScript dossier's Rollup build plugins/dependencies and Rollup build contributions are not applied. Conflicts fail with an error naming the field or package and both values, for example `Conflicting peer dependency "vue"`, `Conflicting dependency "vue"`, `Conflicting package.json field "scripts.build"`, or `Conflicting package.json field "scripts.type-check"`. Identical dependency ranges (for example `typescript ~6.0.3` from TypeScript and Vue's reuses, or `@vue/language-core` shared with `vue-tsc`'s dependency line) collapse to one entry.
- **.gitignore:** No contribution. The base already ignores `node_modules/`, `dist/`, and coverage output. Vite library builds create no source-tree cache; any Vite cache lives under `node_modules/`. No `.vite/` entry is needed.
- **Git hooks:** No contribution. Vue adds no `prepare` step and no hook command; Husky + lint-staged is a separate dossier.
- **lint-staged:** No contribution from this feature. A future lint-staged dossier should include `.vue` files in the lint globs when Vue is enabled (for example `eslint --fix` via `eslint-config-any`'s Vue preset) and must not assume the base JS/TS globs cover SFCs.
- **Build config:** Vue replaces the base Rollup build with `vite.config.js` (Vite library mode + `@vitejs/plugin-vue`, and `unplugin-dts/vite` with `processor: 'vue', bundleTypes: true` when TypeScript is enabled). Structured build-provider contribution rules:
  - Exactly one build provider may be active. If Vue and another Rollup/build feature both contribute a build config or input, fail with `Conflicting build provider: Vite and Rollup` (or `Conflicting build input` for a competing input).
  - Vue's build contribution owns `scripts.build = "vite build"`, `external: ['vue']`, the `src/index.js`/`src/index.ts` entry, ESM output to `dist/index.js` with sourcemap, and conditional declaration emission to the single `dist/index.d.ts`.
  - Vue suppresses `rollup.config.js`, the base `rollup` dev dependency, and the TypeScript dossier's Rollup-only config/dependencies (`rollup-plugin-delete`, `rollup-plugin-esbuild`, `rollup-plugin-dts`, `esbuild`). It does not suppress TypeScript's `tsconfig.json`, `typescript`, `@types/*`, or `tsx` (needed for Node tests).
  - Error if another contribution changes the output targets, marks `vue` as bundled, or adds a second build config path alongside `vite.config.js`.
- **Test setup:** No user-visible test-runner change from base/TypeScript. Vue contributes the test file content variants (`tests/index.test.js` / `.ts`) covering `useGreeting`, and keeps the existing runtime-dependent `test` command and conditional `tsx` dependency. The test files avoid loading `.vue`. Error if another feature replaces the test-runner command incompatibly or changes the test variants such that Vue's composable test no longer applies; a future test-framework feature is expected to extend these tests to SFCs.
- **TypeScript config:** No `tsconfig.json` contribution. Vue reads `typescript.enabled`; `vue-tsc --noEmit` and `unplugin-dts` work with the TypeScript dossier's config unchanged (`include: ["src/", "tests/"]`). Error if another contribution changes the `types` target away from `./dist/index.d.ts` while Vue+TypeScript expect the single bundled declaration. Do not silently edit `tsc --noEmit`: the `type-check` script is replaced with `vue-tsc --noEmit`.
- **README:** Structured contributions to three areas:
  - Requirements bullet: `Vue 3.4 or newer.` added alongside the Node.js/Bun requirement, reflecting the fixed peer `^3.4.0`.
  - Usage snippet: replaces the vanilla `sayHi` example with a Vue SFC example importing `SayHi` and `useGreeting` from the package name.
  - Scripts: the `build` entry is rendered as Vite-backed (`{{packageManager}} run build   # bundle src into dist/ with Vite`), and with TypeScript the `type-check` entry uses `vue-tsc --noEmit` (`# type-check with vue-tsc`) and the build note mentions declarations in `dist/`. Duplicate or conflicting requirements/usage/script entries are errors naming the section (for example `Conflicting README usage contribution`). React and Vue must never both contribute a usage snippet (they conflict as features).
- **eslint.config.mjs:** Vue contributes only the derived preset `vue` when `vue.enabled && eslint.enabled`; the ESLint feature renders `eslint.config.mjs`. Vue never writes or patches the file. What if an explicit incompatible preset is supplied? Fail with the ESLint dossier's `Conflicting ESLint preset "<preset>" with feature "vue"`.

README usage snippet:

```vue
<script setup>
import { SayHi, useGreeting } from '{{packageName}}';

const greeting = useGreeting('Ada');
</script>

<template>
  <p>{{ greeting }}</p>
  <SayHi name="Ada" />
</template>
```

## Relations and ordering

- **Requires:** the core package scaffold, shared-document merge support for `package.json` (peer/dev dependencies, build command, conditional `type-check`), a build-provider slot that can replace the base Rollup build with Vite and suppress Rollup-only files/dependencies, source/test/content variants for `.js`/`.ts` and `.vue` files, and README requirements/usage/scripts contributions. It does not require TypeScript or ESLint.
- **Implications:** when ESLint is enabled, `vue.enabled` derives `eslint.preset = "vue"` unless an explicit compatible preset (`vue`) is given. When TypeScript is enabled, Vue replaces `type-check` with `vue-tsc --noEmit` and adds declaration-bundling tooling.
- **Conflicts:** [`react`](./react.md) (both frameworks own the sample usage, `.jsx`/`.vue`-style source extensions, and framework-specific build transforms; a generated package cannot be both). A future `vue2` feature (separate Vue 2 compatibility track; ESLint also separates `vue` and `vue2` presets) and any other feature that owns the `.vue` SFC slot or the build tool. `--vue` with `--no-vue`; `--vue` with `--react` or `--react-min-version`; an explicit `--eslint-config` preset incompatible with Vue when both are enabled.
- **TypeScript interaction:** reads `typescript.enabled`. It extends the source set with `src/SayHi.vue` (`lang="ts"`), `src/greeting.ts`, and `src/index.ts`; keeps `tsconfig.json` unchanged; reuses `typescript ~6.0.3`, `tsx` (Node tests), `@types/bun`, and `@types/node`; replaces `scripts.type-check` with `vue-tsc --noEmit`; adds `vue-tsc`, `unplugin-dts`, `@vue/language-core`, and `@microsoft/api-extractor`; suppresses the Rollup build plugins/dependencies from the TypeScript dossier; and emits the single `dist/index.d.ts` through `unplugin-dts` rather than `rollup-plugin-dts`. TypeScript's `types`/`exports["."]` remain valid. No TypeScript version change is needed; recheck `vue-tsc`, `unplugin-dts`, and API Extractor if TypeScript moves beyond 6.0.x.
- **ESLint interaction:** reads `vue.enabled`. ESLint derives preset `vue` and renders `anyConfig.vue()`, which bundles `eslint-plugin-vue` and `vue-eslint-parser` and includes Vue + TypeScript/browser layers. No new ESLint dependency is added. A Vue + TypeScript project is linted by the `vue` preset; a JavaScript-only Vue project uses its JS layers. Prompt order puts Vue before `eslint.enabled`/`eslint.preset` so derivation works.
- **React interaction / framework prompt order:** React is asked first (`react.enabled` / `react.minVersion`), then Vue (`vue.enabled`) unless React was enabled. `--react --vue`, `--react-min-version <v> --vue` are errors. Only one framework may own the source/usage/build slot. The proposed order is `package name` → `typescript.enabled` → `react.enabled` → `react.minVersion` → `vue.enabled` → `eslint.enabled` → `eslint.preset` → `description` → `keywords` → `author` → `package manager` → `install` → `git`; wrap-up reconciles the final ordering and exact conflict message with the React and ESLint dossiers. A future Next.js feature is React-based and conflicts with Vue through React.
- **Husky + lint-staged / Commitlint:** no direct interaction. A future hook dossier may run `eslint --fix` on staged `.vue` files when Vue is enabled; no hook wiring is added here.
- **Test frameworks (future):** Vue intentionally does not choose Vitest or another runner. A future test-framework feature must provide a Vue-aware transform for `.vue` tests (for example Vitest with `@vitejs/plugin-vue`, reusing Vite) and can extend the generated tests to render `SayHi` through `vue/server-renderer` or `@vue/test-utils`. Until then, base tests cover the composable only.
- **Derived values:** source/test extensions and contents, `src/SayHi.vue` script variant, `vite.config.js` plugin/entry variant, declaration tooling dependencies, `scripts.type-check`, and README build/type-check wording follow `typescript.enabled`; peer/dev Vue ranges, the requirements bullet, usage snippet, and build provider follow `vue.enabled`; the ESLint preset follows `vue.enabled` through ESLint's derivation.

## Commands and post-install

- No scaffold-time command is added. The command sequence stays `git init` (when enabled) followed by `<manager> install` (when enabled). Vue does not build, type-check, or test during generation.
- No `prepare` script and no hook command are added.
- Generated scripts:
  - `build`: `"vite build"` (both JavaScript and TypeScript Vue). With TypeScript, the `unplugin-dts` plugin also writes the single `dist/index.d.ts` during the same build. Output: `dist/index.js`, `dist/index.js.map`, and (TypeScript) `dist/index.d.ts`.
  - `type-check`: `"vue-tsc --noEmit"` when TypeScript and Vue are enabled; otherwise absent (JavaScript) or TypeScript's `"tsc --noEmit"` (TypeScript without Vue).
  - `test`: unchanged from base or TypeScript (`node --test tests/index.test.js`, `node --import tsx --test tests/index.test.ts`, or `bun test`); Vue does not replace the test runner.
  - `lint` / `lint:fix`: provided by ESLint when enabled; `eslint.config.mjs` uses the derived `vue` preset.
- Next-step output should include the runtime-appropriate build, test, and (when TypeScript) type-check/lint entries contributed by the other features; no extra Vue-specific next-step command is needed. Dry-run lists the Vue files and `vite.config.js`.
- If install is declined, files are still written; `build` fails with missing `vite`/`@vitejs/plugin-vue` (and for TypeScript also missing `vue-tsc`/`unplugin-dts`/`@vue/language-core`/`@microsoft/api-extractor`), and `test`/`type-check` fail until dependencies are installed. The generated README documents the install command.
- If Git is declined or unavailable, nothing changes: no hooks, prepare steps, or ignore changes.
- Dry-run writes nothing and must not spawn `vite`, `vue-tsc`, `unplugin-dts`, `api-extractor`, or TypeScript.

## Edge cases

- **`--yes`, explicit flags, and non-TTY:** `--yes` alone yields no Vue and preserves current output. `--vue --yes` yields JavaScript Vue (`src/index.js`, `src/greeting.js`, `src/SayHi.vue`, JS `tests/index.test.js`, JS `vite.config.js`). `--vue --typescript --yes` yields TypeScript Vue (`.ts` files, `lang="ts"` SFC, TypeScript `vite.config.js` with `unplugin-dts`, `vue-tsc` type-check). `--no-vue` forces Vue off. `--vue` + `--no-vue` fails with `Conflicting options: --vue and --no-vue`; `--vue` + `--react`/`--react-min-version` fails as a feature conflict. A non-TTY run without `--yes` still fails with the existing actionable message; a non-TTY run with `--vue --yes` (and optionally `--typescript`) works with no prompts. With `--vue --eslint --yes`, the ESLint preset is derived as `vue`; `--vue --eslint-config <incompatible>` fails with the incompatible-preset error. `--vue --eslint-config vue --yes` is accepted.
- **Dependencies not installed:** Generated files remain valid. `build` fails until `vite`, `@vitejs/plugin-vue`, and `vue` are installed; TypeScript `build` also requires `unplugin-dts`, `@vue/language-core`, `@microsoft/api-extractor`, and `typescript`; `type-check` requires `vue-tsc` and `typescript`; tests require `vue` (and `tsx` on Node.js TypeScript). `vue` and its dev dependencies are installed locally; the peer is what consumers install. Note `unplugin-dts`'s peers `@vue/language-core` and `@microsoft/api-extractor` are declared explicitly so pnpm strict resolution does not rely on auto-install.
- **Git declined or unavailable:** No effect; no hooks, no prepare script, no extra ignore entries.
- **Module system and package manager differences:** Generated package is ESM (`"type": "module"`). `vite.config.js` is ESM on both Node.js and Bun. `dist/index.js` imports `vue` externally. npm, pnpm, yarn, and Bun resolve local binaries through their script runner. Node.js tests import the `.ts` composable through `tsx`; Bun runs it natively. The built bundle was verified to render on Node.js 26.15 and Bun 1.4.5.
- **Engine floor:** Vite 8 and `@vitejs/plugin-vue` require Node.js `^20.19.0 || >=22.12.0`; `@microsoft/api-extractor` requires `>=20.9.0`; `unplugin-dts` docs state Node.js `>=20`. The generated template still declares `engines.node >=20.17.0` and `engines.bun >=1.1.0`. Installing on Node.js 20.17 may emit engine warnings or fail under strict engine enforcement. Vue leaves `engines` unchanged; wrap-up decides whether to raise the base engine floor (which also affects `eslint-config-any`'s `node >=22` and the TypeScript dossier's `@types/node`/`tsx`).
- **TypeScript declarations and resolution:** `unplugin-dts` with `bundleTypes: true` emits one `dist/index.d.ts` that imports `ComputedRef`, `DefineComponent`, and related types from `vue`; consumers using `moduleResolution: "bundler"` resolve both exports with `tsc --noEmit` (verified). Because plain `tsc` cannot process `.vue` imports, the project's `type-check` script must be `vue-tsc --noEmit`; invoking bare `tsc --noEmit` on the source fails with `Cannot find module './SayHi.vue'`. `unplugin-dts` reads the top-level `tsconfig.json`; the existing `include: ["src/", "tests/"]` worked and did not emit test declarations into `dist/`.
- **Vue 3.4 minimum:** `^3.4.0` resolves the latest 3.x (`3.5.47` at verification) and accepts 3.4 through `<4.0.0`. The sample was built and passed its tests against `3.4.38` and `3.5.47`; `@vitejs/plugin-vue` peers `vue ^3.2.25`, so 3.4 is supported. Vue 3.6 is currently RC (`3.6.0-rc.19`) and is not required; stable 3.6 will satisfy `^3.4.0`. Vue 2 / `vue2` is a separate future feature and must conflict rather than mix SFC extensions or build config.
- **SFC test coverage gap:** `node --test` (with or without `tsx`) and `bun test` cannot load `.vue` files; importing `src/index.js` in a base test fails with `ERR_UNKNOWN_FILE_EXTENSION` (Node) or a missing-template warning (Bun). Generated tests import `src/greeting.*` only. A future test-framework feature (for example Vitest + `@vitejs/plugin-vue`) should add SFC tests; the build output was independently verified to render `SayHi` (`<span>Hello, World!</span>` and `<span>Hello, Ada!</span>`) via `createSSRApp` + `renderToString` on both runtimes.
- **CSS and `<style>` blocks:** Out of scope. The generated sample has no `<style>`; Vite would handle styles only when users add them, and no styling/preprocessor dependencies or CSS export policy are configured. A future styling dossier or user edit would need to decide whether Vite emits a CSS asset.
- **Build provider replacement:** The base template and TypeScript dossier assume Rollup. Vue packages must not emit `rollup.config.js`, `rollup`, `rollup-plugin-*`, or `esbuild`, and must not receive TypeScript's Rollup build contributions. Until the composable-feature contract defines a build-provider slot/supersedes mechanism, this remains a wrap-up reconciliation item.
- **ESLint preset derivation:** If ESLint and Vue are enabled, the preset is `vue`; `--eslint-config vue` is accepted/derived, and incompatible explicit presets (for example `node`, `react`) fail with `Conflicting ESLint preset "<preset>" with feature "vue"`. The Vue preset does not depend on TypeScript or test choices. With TypeScript, `eslint-config-any` applies its TypeScript layer to `.vue`/`.ts` files; with JavaScript only, its JS/Vue layers apply.
- **Framework conflicts:** React + Vue is rejected as a feature conflict; the two must not merge README usage, source extensions, or build transforms. The Vue prompt is skipped when React is enabled; flags enabling both fail. Future Next.js is React-based and therefore conflicts with Vue through React. Another future framework owning `.vue` or a different build tool must declare a conflict or extend the same build-provider contract.
- **Vite config API drift:** The config uses Vite 8's `build.rolldownOptions` (Vite 8 is Rolldown-based). Upgrading/downgrading across Vite major lines that rename this key must update the template and recheck `@vitejs/plugin-vue` and `unplugin-dts` compatibility.

## Acceptance criteria

- **Minimal generated JavaScript Vue project:** `create-js-pkg demo --vue --yes --no-install --no-git` creates `.gitignore`, `LICENSE`, `README.md`, `package.json`, `vite.config.js`, `src/index.js`, `src/greeting.js`, `src/SayHi.vue`, and `tests/index.test.js`; no `src/index.ts`, `src/greeting.ts`, `tests/index.test.ts`, `rollup.config.js`, `tsconfig.json`, or `eslint.config.mjs`. `package.json` declares `peerDependencies.vue = "^3.4.0"`, dev dependencies `vue ^3.4.0`, `vite ^8.4.4`, `@vitejs/plugin-vue ^6.1.1`, no `rollup` or Rollup plugins, no `@types/*`/`vue-tsc`/`unplugin-dts`, `scripts.build = "vite build"`, and the runtime-appropriate base `scripts.test` (`node --test tests/index.test.js` or `bun test`). `vite.config.js` has the JavaScript variant (entry `src/index.js`, `external: ['vue']`, no dts plugin). `README.md` documents the Vue 3.4+ requirement (Vue usage snippet) and Vite build.
- **Default stays unchanged:** `create-js-pkg demo --yes --no-install --no-git` and `create-js-pkg demo --no-vue --yes --no-install --no-git` produce exactly the current vanilla JavaScript tree, scripts, and `package.json`, with no Vue dependencies or files.
- **TypeScript + Vue generated project:** `create-js-pkg demo --typescript --vue --yes --no-install --no-git` creates `vite.config.js` with `unplugin-dts/vite`, `dts({ processor: 'vue', bundleTypes: true })`, and entry `src/index.ts`; `src/index.ts`, `src/greeting.ts`, `src/SayHi.vue` with `<script setup lang="ts">`, `tests/index.test.ts`, and the unchanged TypeScript `tsconfig.json`. `package.json` has a single `typescript ~6.0.3`, `devDependencies` `vue-tsc ^3.4.2`, `unplugin-dts ^1.1.2`, `@vue/language-core ^3.4.2`, `@microsoft/api-extractor ^7.61.1`, no `rollup`/`rollup-plugin-*`/`esbuild`, `scripts.build = "vite build"`, `scripts.type-check = "vue-tsc --noEmit"`, runtime-appropriate `scripts.test` (`node --import tsx --test tests/index.test.ts` or `bun test`), and the TypeScript `types`/`exports["."]` entries. `README.md` documents `vue-tsc --noEmit` and Vite declarations.
- **Generated project works:** after install, on Node.js and Bun: `vite build` produces `dist/index.js` and `dist/index.js.map`, imports `vue` externally (does not inline Vue), and exports `SayHi` and `useGreeting`; TypeScript additionally produces a single `dist/index.d.ts` declaring both exports, and `vue-tsc --noEmit` exits 0; generated tests pass with `node --test` / `node --import tsx --test` and `bun test`; rendering `SayHi` from `dist/index.js` with `createSSRApp` + `renderToString` from `vue/server-renderer` outputs `<span>Hello, World!</span>` (no props) and `<span>Hello, Ada!</span>`; with ESLint enabled, `eslint.config.mjs` renders `anyConfig.vue()` and `lint` exits 0. Consumer `tsc --noEmit` resolves `SayHi` and `useGreeting` from the published types.
- **Combined with related features:** shared-document merges preserve other features' scripts, dependencies, README sections, and config files. Conflicts in `peerDependencies.vue`, dev dependencies, `scripts.build`, `scripts.type-check`, build provider (Vite vs Rollup), README usage/requirements, or the ESLint preset derivation throw the documented error instead of overwriting. Duplicate identical dependency ranges collapse to one entry. Vue + ESLint derives the `vue` preset without prompting; Vue + TypeScript uses the `.ts`/`.vue` variants and single bundled declaration; Vue + React fails as a feature conflict. TypeScript's Rollup plugins/dependencies are absent from Vue + TypeScript output.
- **Dry-run output:** `--dry-run --vue` lists `vite.config.js`, `src/index.js`, `src/greeting.js`, `src/SayHi.vue`, `tests/index.test.js`, and the existing files, with the normal commands (`git init`, `<manager> install`), writes nothing, and spawns nothing. `--dry-run --typescript --vue` lists `src/index.ts`, `src/greeting.ts`, `src/SayHi.vue`, `tests/index.test.ts`, `tsconfig.json`, and `vite.config.js` (TypeScript variant). `--vue --yes --no-install --no-git` produces a plan with no commands.
- **Automated tests:** unit tests cover `vue.enabled` default, `--vue`, `--no-vue`, conflicting flags, React+Vue feature conflicts, framework prompt skipping/ordering, `--yes`/non-TTY behavior, the `.js`/`.ts` source/greeting/test/SFC variant winners and variant errors, JavaScript vs TypeScript `vite.config.js` rendering, SFC script variants, `package.json` peer/dev/build/type-check contributions and suppression of Rollup files/deps, conditional TypeScript declaration dependencies, README contributions, and ESLint preset derivation/conflict with `--eslint-config`. Shared-merge tests cover success and every conflict message (dependencies, scripts, build provider, README, ESLint preset). Integration tests generate JavaScript Vue, TypeScript Vue, Vue + ESLint, and TypeScript Vue + ESLint for both runtimes, assert file trees and rendered contents, run `vite build`, `vue-tsc --noEmit`, generated tests, and lint after install, and verify the built bundle renders through `vue/server-renderer` and that TypeScript declarations resolve in a consumer check.

## Open questions

None. The fixed `^3.4.0` Vue range, Vite-only build with no test framework, single bundled `dist/index.d.ts` via `unplugin-dts` + API Extractor, base-runner composable tests with SFC testing deferred, and the `vue` ESLint preset derivation are resolved above. Deferred test-framework work and the Vite/Rollup build-provider reconciliation are recorded in [Wrap-up handoff](#wrap-up-handoff).

## Wrap-up handoff

- **Shared wiring or registry edits deferred to wrap-up:**
  - Add the Vue feature descriptor, Vite config/SFC/greeting/test templates (JavaScript and TypeScript variants), and mirrored tests at the contract-defined paths; this session adds only this dossier.
  - Register `--vue` / `--no-vue` in `src/args.ts` and `HELP_TEXT`, including conflicting-options and feature-conflict errors; update `README.md` options and examples.
  - Insert `vue.enabled` after `react.enabled` / `react.minVersion` and before `eslint.enabled` / `eslint.preset`; skip the Vue prompt when React is enabled; update `src/scaffold/prompts.ts`, `src/scaffold/config.ts`, and authored specs. Reconcile the exact framework conflict message with the React dossier.
  - Add structured merge support for `peerDependencies.vue`, dependency suppression/replacement, `scripts.build` replacement with Vite, conditional `scripts.type-check` replacement with `vue-tsc --noEmit`, a build-provider slot that suppresses `rollup.config.js` and Rollup-only dependencies (including TypeScript's Rollup plugins), the `.js`/`.ts`/`.vue` source and test content variants, and README requirements/usage/scripts contributions.
  - Encode Vue dependency declarations and conditional TypeScript tooling as feature data rather than scattered conditionals; keep Vue externalization (`external: ['vue']`) and output paths in the build contribution.
  - Expose `vue.enabled` to the ESLint feature for preset derivation; include Vue files in dry-run and next-step output.
  - Update `.agents/context/architecture.md`, `docs/architecture.md`, `docs/specs/`, and `README.md` once implemented; link this dossier from the tooling docs and mark its status.
- **Cross-tool reconciliation needed:**
  - Base build/base template: confirm the build-provider/supersedes design so Vue packages omit `rollup.config.js`, `rollup`, and Rollup plugins; confirm how TypeScript's Rollup build contributions are suppressed for Vue+TypeScript while keeping `tsconfig.json`, `typescript`, `@types/*`, and `tsx`. Decide whether to raise base `engines.node` to satisfy Vite 8 (`^20.19 || >=22.12`); this also affects `eslint-config-any` (`node >=22`) and the TypeScript dossier's `@types/node`/`tsx`.
  - TypeScript: reuse `typescript ~6.0.3`, unchanged `tsconfig.json`, `tsx`, `@types/bun`, `@types/node`; replace `type-check` with `vue-tsc --noEmit`; add `vue-tsc`, `unplugin-dts`, `@vue/language-core`, `@microsoft/api-extractor`; keep `types`/`exports["."]` pointing at the single `dist/index.d.ts`. Recheck these tools when TypeScript moves past 6.0.x or 7.x.
  - ESLint: derive `eslint.preset = "vue"` from `vue.enabled`; render `anyConfig.vue()`; accept `--eslint-config vue`; reject incompatible explicit presets with the ESLint dossier's message. No extra ESLint dependencies; ensure `lint-staged` (if added) includes `.vue` globs.
  - React: enforce mutual exclusion in prompts, flags, source/README/build ownership; skip the Vue prompt when React is enabled; fail `--react`/`--react-min-version` + `--vue` as conflicting features. A future Next.js feature is React-based and conflicts with Vue through React.
  - Test frameworks (future): Vue intentionally does not decide Vitest/etc.; base `node:test`/`bun test` cannot load `.vue`. The test-framework dossier must add a Vue-aware `.vue` transform (for example Vitest + `@vitejs/plugin-vue`, reusing Vite), update the generated tests to cover `SayHi`, and reconcile the test script/command ownership. Until then tests cover `useGreeting` via `src/greeting.*`.
  - Husky + lint-staged: include `.vue` globs when Vue is enabled; decide whether hooks run tests/type-check; no hook wiring inside this feature.
  - Vue2 (future): maintain separate `vue2` feature/dossier if needed; enforce conflict with Vue 3 and keep the ESLint `vue2` preset separate. Payload/config remain Vue 3.4+ only.
  - Tooling docs: add `docs/tooling/vue.md` to any tooling index/docs and verify relative links.
- **Blockers:**
  - No accepted composable-feature contract exists yet: specs [0001](../specs/0001-scaffolding-mvp.md) and [0002](../specs/0002-guided-prompts.md) and ADRs [0001](../adr/0001-scaffolding-architecture.md)–[0003](../adr/0003-guided-prompts-and-git-identity.md) describe one fixed `vanilla-js` template. In particular, the build-provider/supersedes mechanism needed to replace Rollup with Vite is not defined. Implementation must wait for that contract and stays `designed` until then.
- **Suggested atomic commits:**
  1. `docs(tooling): design Vue tool setup`
  2. `feat(tools): add Vue feature descriptor and Vite/SFC template variants` (with variant-rendering tests)
  3. `feat(scaffold): support Vite build provider and Rollup suppression for Vue` (with build-config merge/conflict tests)
  4. `feat(cli): add Vue flag and prompt` (with args, prompt, conflict, and non-TTY tests)
  5. `feat(scaffold): merge Vue package, declaration, test, and README contributions` (with merge and generated-output integration tests)
  6. `docs: document the Vue setup` (README, architecture map, spec updates, dossier status)
