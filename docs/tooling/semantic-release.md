# Semantic Release setup

- **Slug:** `semantic-release`
- **Status:** `designed`
- **Kind:** versioning
- **Category:** `versioning`
- **Parent group or category:** `git-workflow` (parent group; sibling category `git-hooks`)
- **Requires (features or capabilities):** Git initialization (`git` capability, `git: true`) and a publishable package (the scaffold's `private: true` fallback is rejected)
- **Conflicts with:** `--no-git`, `--no-semantic-release`, the scaffold's `private: true` package fallback, any other writer of `.github/workflows/release.yml`, conflicting `scripts.release` entries or dependency ranges, and any future `versioning` category peer (for example Changesets) through category exclusivity
- **Last verified:** 2026-12-17

## Purpose

Selecting this setup configures the generated package for automated releases from Conventional Commits with [semantic-release](https://semantic-release.org/), mirroring this repository's configuration with the user decisions recorded below:

- `.releaserc` configures the four release channels (`main` → npm `latest`, `next` → `rc`, `beta` → `beta`, `alpha` → `alpha`), the Conventional Commits preset, and this repository's release rules: `feat` is minor, every other conventional type (`fix`, `perf`, `refactor`, `style`, `test`, `build`, `ci`, `chore`, `docs`, `revert`) is patch, and a `BREAKING CHANGE:`/`BREAKING CHANGES:` footer is major.
- `package.json` gains `"release": "semantic-release"` and declares `semantic-release` plus its four default plugins and `conventional-changelog-conventionalcommits` in `devDependencies` (local installation, reference plugin list).
- `.github/workflows/release.yml` runs on pushes to `main`, `next`, `beta`, and `alpha`: it checks out full history, installs dependencies with the resolved package manager, builds, runs the enabled quality scripts, and runs `semantic-release` on Node.js 26 with `NPM_TOKEN` and `GITHUB_TOKEN`.
- `README.md` gains a structured "Releasing" section documenting commit types, channels, the workflow, and the required secrets.
- No release commit is created: the setup deliberately omits this repository's `scripts/release-commit.mjs` hook and `@semantic-release/git` (user decision, matching official guidance). The published npm tarball and GitHub release receive the computed version; the repository's `package.json` stays at its scaffolded version.

Out of scope: a separate `.github/workflows/ci.yml` (user chose the release workflow only), creating the GitHub repository/remote or secrets, configuring a Trusted Publisher on npmjs, changelog files (`CHANGELOG.md`) or conventional-changelog CLI, `@semantic-release/git` and release commits, custom semantic-release plugins such as `release-commit.mjs`, commitlint or Git hook wiring, non-GitHub CI providers, branch protection/rulesets, additional versioning tools (Changesets and friends are future `versioning` category peers), other branch models, private packages, publishing outside npm (`publishConfig` is native base-template data, not this feature's contribution), and running a release during scaffolding.

No runtime modules are added in this session because the composable-feature contract does not exist yet. This dossier is the implementation handoff for that contract.

## References

Official documentation and package metadata checked on 2026-12-17:

- [semantic-release — Configuration](https://semantic-release.org/usage/configuration/) — config files (`.releaserc` JSON/YAML, `release.config.*`, or `package.json#release`), `branches`, `plugins`, `repositoryUrl`, `tagFormat` (`v${version}`), `dryRun` (default true outside CI), `ci`, and `debug`.
- [semantic-release — Getting started](https://semantic-release.org/usage/getting-started/) and [CI Configuration](https://semantic-release.org/usage/ci-configuration/) — run only after tests succeed; push access to tags plus `GITHUB_TOKEN`/`GH_TOKEN`; npm token or trusted publishing; `NPM_TOKEN` env for `@semantic-release/npm`.
- [semantic-release — Running semantic-release](https://semantic-release.org/usage/running/) — the docs recommend `npx` with pinned majors and say local installation is not recommended; this setup intentionally uses a local devDependency (user decision, matching this repository).
- [semantic-release — Plugins](https://semantic-release.org/foundation/plugins/) — the four default plugins are part of `semantic-release` and the docs say they should not be installed separately; this setup declares them explicitly (user decision, matching this repository's plugin list).
- [semantic-release — GitHub Actions recipe](https://semantic-release.org/recipes/ci-configurations/github-actions/) — `fetch-depth: 0`, `id-token: write` for npm provenance/trusted publishing, permissions `contents`/`issues`/`pull-requests: write`, do not set `registry-url` in `actions/setup-node`, recommendation against committing `package.json` during release (`@semantic-release/git` only under branch protection with a GitHub App token).
- [semantic-release — Node version requirement](https://semantic-release.org/support/node-version/) — page text still mentions Node.js 22.14, but the published `semantic-release@26.0.x` and `@semantic-release/core@1.0.0` metadata and the v26.0.0-beta.6 release note require Node.js `>=26.13.0` (Node 26 LTS); the package metadata and release note are authoritative.
- [semantic-release v26.0.2 release](https://github.com/semantic-release/semantic-release/releases/tag/v26.0.2) — `26.0.0` integrates `@semantic-release/core`; `26.0.2` updates core to `1.0.0` and fixes CI config handling.
- [semantic-release README (26.0.1, installed in this repository)](https://github.com/semantic-release/semantic-release) — default plugin profile and configuration model remain backward compatible.
- [`@semantic-release/core` README](https://github.com/semantic-release/core) — core orchestration engine; plugins in the new major declare peer `@semantic-release/core >=1.0.0`.
- Plugin READMEs from the installed packages: [`@semantic-release/commit-analyzer`](https://github.com/semantic-release/commit-analyzer) (`preset`, `presetConfig`, `releaseRules`, `parserOpts`; angular and conventionalcommits presets ship with the plugin), [`@semantic-release/release-notes-generator`](https://github.com/semantic-release/release-notes-generator) (`preset`, `parserOpts`, `writerOpts`, `presetConfig`), [`@semantic-release/npm`](https://github.com/semantic-release/npm) (`npmPublish` defaults to false when `private: true`; `prepare` runs `npm version <version> --no-git-tag-version`; `publishConfig.registry/dist-tag/provenance`; `NPM_TOKEN`; trusted publishing via `id-token: write`), [`@semantic-release/github`](https://github.com/semantic-release/github) (GitHub authentication and permissions), and [`@semantic-release/git`](https://github.com/semantic-release/git) (warning against release commits; not used).
- [`conventional-changelog-conventionalcommits`](https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-changelog-conventionalcommits) — Conventional Commits preset and specification.
- [`actions/setup-node`](https://github.com/actions/setup-node) — `node-version`; the GitHub Actions recipe warns against setting `registry-url` when semantic-release manages npm publishing.

Versions verified against the npm registry on 2026-12-17 and in throwaway generated-like projects on Node.js 26.15.0, Bun 1.4.5, npm 11.21.3, and pnpm 11.5.2:

| Package                                      | Version checked | Notes                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `semantic-release`                           | `26.0.2`        | Latest stable (`latest`), published 2026-12-07. ESM, `bin: semantic-release`. Engines `node >=26.13`. Depends on `@semantic-release/core ^1.0.0` and `@semantic-release/{npm,github,commit-analyzer,release-notes-generator}`. Range `^26.0.2` stays below 27.                                                       |
| `@semantic-release/core`                     | `1.0.0`         | Latest stable, transitive dependency of `semantic-release`; engines `node >=26.13`. Not declared explicitly: the peer requirement of the plugin majors below is satisfied transitively (verified on Bun, npm, and pnpm installs with no peer errors).                                                                |
| `@semantic-release/commit-analyzer`          | `14.0.0`        | Latest stable, published 2026-12-13. Engines `node >=26.13`; peer `@semantic-release/core >=1.0.0`; depends on `conventional-changelog-conventionalcommits ^10.0.0`. Range `^14.0.0`.                                                                                                                                |
| `@semantic-release/release-notes-generator`  | `15.0.1`        | Latest stable, published 2026-12-13. Engines `node >=26.13`; peer `@semantic-release/core >=1.0.0`. Range `^15.0.1`.                                                                                                                                                                                                 |
| `@semantic-release/npm`                      | `14.0.0`        | Latest stable, published 2026-12-13. Engines `node >=26.13`; peer `@semantic-release/core >=1.0.0`; bundles npm CLI `^12.2.1`. Range `^14.0.0`.                                                                                                                                                                      |
| `@semantic-release/github`                   | `12.0.11`       | Engines `node ^22.14.0 \|\| >=24.10.0`; peer `semantic-release >=24.1.0`. Latest `13.0.0` (published 2026-12-13) requires `@semantic-release/core >=1.0.0` and `node >=26.13`, but `semantic-release@26.0.2` itself depends on `^12.0.0`; keep `^12.0.11` and recheck when `semantic-release` raises its dependency. |
| `conventional-changelog-conventionalcommits` | `10.4.1`        | Latest stable, published 2026-10-05. Engines `node >=22`. `^10.4.1` matches the plugin majors above (`^10.0.0`). The reference repository's `^9.3.1` belongs to the semantic-release 25-era plugin line.                                                                                                             |

Verified behaviors and constraints:

- `bun install`, `npm install`, and `pnpm install` with the six declared packages resolve `semantic-release@26.0.2`, `@semantic-release/core@1.0.0`, `commit-analyzer@14.0.0`, `release-notes-generator@15.0.1`, `npm@14.0.0`, `github@12.0.11`, and `conventional-changelog-conventionalcommits@10.4.1` with no peer errors; `npm ls --depth=0` lists the six direct packages cleanly.
- A local dry run (`semantic-release --dry-run --no-ci --repository-url https://github.com/acme/probe.git` with a local bare remote rewritten through `git config url.<path>.insteadOf`) loaded every configured plugin and generated release notes with the reference-style `.releaserc` (no `scripts/release-commit.mjs` plugin). With the reference `releaseRules`, `docs:` and `chore:` commits analyze as `patch`, `feat:` as `minor`; a breaking footer produces `major`.
- The `conventionalcommits` preset worked without `presetConfig` with the installed preset `10.4.1` (despite the plugin README note saying `presetConfig` must be set); `presetConfig` remains optional in this configuration.
- With no previous Git tag, semantic-release computed the first release as `1.0.0` even when the only commit was a `fix:` commit, independent of the scaffolded `0.1.0` in `package.json`.
- Locally, `semantic-release` defaults to dry-run when not in CI (`ci: false`/`--no-ci` disables that); in CI it skips pull-request runs and requires a push-capable remote. It calls `git ls-remote` against the repository URL, so a local run in a repository without a remote fails; GitHub Actions `actions/checkout` provides the `origin` remote and `fetch-depth: 0` provides the history.
- `@semantic-release/npm` skips npm authentication and publish when `package.json#private` is `true` (`npmPublish` defaults to false); this setup rejects private packages instead (user decision). Its `prepare` step runs `npm version <version> --no-git-tag-version`, updating `package.json` in the working tree without committing; `npm publish` runs lifecycle hooks such as `prepack` and `prepare`, so the base template's native `prepack` builds `dist/` during publish.
- Bun 1.4.5 ran the CLI (`bun run release` and direct `node_modules/.bin/semantic-release`) successfully in dry-run, but all semantic-release 26 packages declare Node `>=26.13`; the workflow runs the release step on Node.js 26 via `npm run release`, matching this repository.
- Node.js 26 ships without Corepack, so the generated workflow installs pnpm or Yarn explicitly instead of calling `corepack enable`.

Constraints:

- Semantic-release 26 is ESM-only and requires Node.js `>=26.13`; the generated package still declares `engines.node >=20.17.0` and `engines.bun >=1.1.0`. Installing the devDependencies on Node 20/22/24 may warn or fail under strict engine enforcement; wrap-up decides whether to reconcile the base engine floor (several other dossiers already indicate the same need). The workflow itself always uses Node 26.
- Plugin majors must stay aligned with the `semantic-release` line: 26.0.2 pairs with commit-analyzer 14, release-notes-generator 15, npm 14, github 12, and conventionalcommits 10. Copying the reference repository's older plugin ranges (`^13.0.1`, `^14.1.1`, `^13.2.0`, `^12.0.11`, `^9.3.1`) would mix semantic-release 25-era plugins with 26 and is avoided; the plugin list is the same, the ranges are aligned.
- `.releaserc` uses the JSON content of this repository's config minus the `./scripts/release-commit.mjs` plugin. The GitHub plugin is kept; the npm plugin uses `NPM_TOKEN`.
- The workflow is GitHub Actions-only and mirrors this repository's pinned action revisions (`actions/checkout`, `actions/setup-node`, `actions/setup-bun`, `actions/cache`). Other CI providers are out of scope.

## Category and selection

- **Category metadata (new):**

  | Field                      | Value                                                                                                               |
  | -------------------------- | ------------------------------------------------------------------------------------------------------------------- |
  | `id`                       | `versioning`                                                                                                        |
  | `label`                    | `Versioning`                                                                                                        |
  | `description`              | `How the package version is calculated and published from Git history.`                                             |
  | State                      | `optional` (inactive preserves the current scaffold and `--yes` output)                                             |
  | Parent group               | `git-workflow` (parent group alongside the sibling `git-hooks` category; parent activation is the `git` capability) |
  | Ordered members            | `semantic-release`; future members such as `changesets` join in wrap-up-defined order                               |
  | Default member when active | `semantic-release` (singleton auto-selection; no member-choice prompt while it is the only member)                  |
  | Conditional availability   | Inactive when `git` is false; unavailable for packages marked `private: true`                                       |

- **Parent group metadata (new):** `id: git-workflow`, `label: Git workflow`, description `Git hooks and automated release tooling for the repository.`, optional. It groups the sibling categories `git-hooks` (currently [`husky`](./husky.md)) and `versioning` (this dossier) for organization and prompt order. Both child categories require the `git` capability; neither requires the other. Nesting does not express that dependency—the `git` requirement is explicit. Prompt order inside the group: Git hooks first, then Versioning.
- **Mutual exclusion:** all `versioning` members share the single-choice category. When the category is active, the single member `semantic-release` auto-selects with no extra selection question. When a second member (for example `changesets`) is added, the member-selection prompt appears automatically with ordered options and the category-level default; members are mutually exclusive through category membership, not pairwise conflicts.
- **Activation and requirements:** the category is optional and active only when the user activates it (`versioning.enabled = true`), passes `--semantic-release`, or a future feature requires a versioning tool. Activation requires the `git` capability (`git: true`); with Git disabled the category is unavailable. Selected features with a `git` requirement use the wrap-up policy; this dossier expects rejection with a conflict error for explicit flags (`Conflicting options: --semantic-release and --no-git`) and hiding the prompt in interactive runs when Git is declined, matching [`husky`](./husky.md). Selecting `semantic-release` also rejects packages the scaffold marks `private: true`: `Semantic Release requires a publishable package; "<packageName>" is marked private`. The rejection applies after the package-name decision (taken name marked private) resolves and to `--yes` runs where a taken name is marked private automatically; interactive runs with a private package force the category inactive and explicit `--semantic-release` fails with the error above.
- **Defaults:** inactive for `--yes` and non-TTY runs without flags, preserving current output. No context-derived default is needed; semantic-release is opt-in. When `--semantic-release` is given, the category activates and the singleton member auto-selects. Non-TTY with `--yes --semantic-release` and Git enabled (and a publishable package) runs without prompts.
- **CLI mapping:**
  - `--semantic-release` activates the `versioning` category and selects the `semantic-release` member (no value); it implies the category activation. `--no-semantic-release` deactivates the category / excludes the member (no value).
  - Passing both `--semantic-release` and `--no-semantic-release` is an error: `Conflicting options: --semantic-release and --no-semantic-release`, not last-one-wins.
  - `--semantic-release` with `--no-git` is an error: `Conflicting options: --semantic-release and --no-git`. `--no-semantic-release` with `--no-git` is a harmless no-op (category already unavailable).
  - A future shared category flag (for example `--versioning <semantic-release|none>` or `--versioning <member>` once multiple members exist) may be added in wrap-up; for now the member flag maps to the category. Unknown values for any future category flag fail with the closed member list.
  - No short aliases. Flags and the activation prompt are skipped when `--yes` is given; `--yes` defaults the category to inactive unless `--semantic-release` is passed.
- **Replacement behavior:** does not replace base files or scripts. It adds `.releaserc`, `.github/workflows/release.yml`, `scripts.release`, six `devDependencies` entries, and a README section. It does not touch `scripts.test`, `scripts.build`, `scripts.prepack`, `version`, `publishConfig`, `engines`, source, tests, build config, or manifests. The base template is expected to provide `prepack` and `publishConfig` natively (user decision; see [Relations and ordering](#relations-and-ordering)).

## Prompts

| Id                   | Type    | Message                                                                                                    | Options / default | Shown when                                                                                                                                                                                                                                                                | `--yes` value | Flag                                           |
| -------------------- | ------- | ---------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ---------------------------------------------- |
| `versioning.enabled` | confirm | `Set up automated releases with Semantic Release?` (the words `Semantic Release` are emphasized bold-cyan) | default `false`   | Interactive, without `--yes`, when neither `--semantic-release` nor `--no-semantic-release` is given, `git` is enabled, and the package is not marked private. When a future second member joins, this becomes the category's member select with a `None` option default. | `false`       | `--semantic-release` / `--no-semantic-release` |

- **Category selection prompt:** `versioning.enabled` is the activation prompt for the optional category. Because `semantic-release` is currently the only member, activating the category auto-selects it with no further question; the prompt wording stays sufficient when another member later turns activation into a single-select (or the prompt becomes a `versioning.tool` select in wrap-up with the same flag mapping).
- **No feature follow-up prompts:** branch model (four reference channels), plugin list, workflow/auth configuration, and release commit behavior are fixed by this dossier (user decisions). Asking them would create combinations this dossier does not test. Anything needing different behavior should be a future flag/dossier change.
- **Prompt order:** inside the `git-workflow` parent group, after `git` and after the Git hooks prompts: `... → package manager → unit-testing runner → unit-testing.location → git → husky.enabled → husky.hooks → versioning.enabled → description → keywords → author → install`. Wrap-up reconciles the exact slot with the ordering recorded in the Husky, test-runner, TypeScript, ESLint, React, and Vue dossiers; `git` must precede both sibling categories. The versioning prompt does not depend on TypeScript, ESLint, framework, or test-runner answers (only the workflow rendering consumes them).
- **Derived values:** presence of `.releaserc`, workflow, package contributions, and README section follows category activation / `semantic-release` selection; workflow conditional lines follow `typescript.enabled`, `eslint.enabled`, `husky.enabled`, and the resolved package manager. No prompt answers feed back into other features.

## Package changes

### Dependencies

| Package                                      | Range      | Field             | Reason                                                                                                                                                                                                                                                                | Condition                   |
| -------------------------------------------- | ---------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `semantic-release`                           | `^26.0.2`  | `devDependencies` | CLI that analyzes commits, computes the version, generates notes, tags, and orchestrates plugins. Latest stable line; Node `>=26.13`. Range stays below 27.                                                                                                           | `semantic-release selected` |
| `@semantic-release/commit-analyzer`          | `^14.0.0`  | `devDependencies` | Default plugin declared explicitly (reference plugin list, user decision): applies the `conventionalcommits` preset and `releaseRules`. Major aligned with `semantic-release@26.0.2`; engines `node >=26.13`.                                                         | `semantic-release selected` |
| `@semantic-release/release-notes-generator`  | `^15.0.1`  | `devDependencies` | Default plugin declared explicitly: generates release notes with the `conventionalcommits` preset. Major aligned with `semantic-release@26.0.2`; engines `node >=26.13`.                                                                                              | `semantic-release selected` |
| `@semantic-release/npm`                      | `^14.0.0`  | `devDependencies` | Default plugin declared explicitly: updates `package.json` version and publishes to npm with `NPM_TOKEN` and publish provenance. Major aligned with `semantic-release@26.0.2`; engines `node >=26.13`.                                                                | `semantic-release selected` |
| `@semantic-release/github`                   | `^12.0.11` | `devDependencies` | Default plugin declared explicitly: publishes GitHub releases and comments on released issues/PRs. Pinned to the 12.x line `semantic-release@26.0.2` depends on; 13.0.0 requires the new core peer and is not yet paired with semantic-release 26.0.2.                | `semantic-release selected` |
| `conventional-changelog-conventionalcommits` | `^10.4.1`  | `devDependencies` | Conventional Commits preset used by both analyzer and notes generator; matches the `^10.0.0` dependency of the semantic-release 26 plugin line (the preset ships transitively, but is declared explicitly as part of the reference plugin list). Engines `node >=22`. | `semantic-release selected` |

Not declared:

- `@semantic-release/core` is not a direct dependency; `semantic-release` depends on `^1.0.0`, satisfying the plugin peers transitively (verified with Bun, npm, and pnpm). Adding it directly is unnecessary and risks version drift.
- `@semantic-release/git` is not declared (no release commit; official warning against committing during release).
- No custom plugin script or extra package (`scripts/release-commit.mjs` is deliberately omitted).
- No release tooling is declared for other features; the workflow's `npm run release` invokes the local `semantic-release` binary through the `release` script.

### package.json fields and scripts

| Field or script   | Value                | Merge rule                                                                                                                                                                                                                                                                            | Condition                   |
| ----------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `scripts.release` | `"semantic-release"` | Add key. Error if another feature defines `release` with a different command (`Conflicting package.json field "scripts.release"`). Identical value collapses.                                                                                                                         | `semantic-release selected` |
| `devDependencies` | Packages above       | Merge keyed by package. Error if another feature declares the same package with a different range (`Conflicting dependency "<package>"`). Identical ranges collapse to one entry.                                                                                                     | `semantic-release selected` |
| `publishConfig`   | Native base field    | Not contributed by this feature (user decision: native base-template data). Expected native value: `{ "provenance": true, "access": "public", "tag": "latest" }`, matching the reference repository. Wrap-up/base template owns it; semantic-release only relies on it being present. | always (base-owned)         |
| `prepack`         | Native base field    | Not contributed by this feature (user decision: native base-template data). Expected native script builds `dist/` before packing, for example `"<packageManager> run build"` (reference uses `"npm run build"`); the base template's script ownership decides the exact token.        | always (base-owned)         |
| `version`         | Unchanged (`0.1.0`)  | Never edited by this feature or by scaffolding. semantic-release computes versions from Git tags; `@semantic-release/npm` updates `package.json` only in CI's working tree before publishing (`npm version --no-git-tag-version`), and no release commit is pushed.                   | always                      |
| `engines`         | Unchanged            | This feature does not raise the generated package's runtime floor; the workflow runs on Node 26 as required by semantic-release 26. See [Edge cases](#edge-cases).                                                                                                                    | always                      |
| Other fields      | Unchanged            | `type`, `exports`, `files`, `main`, `module`, `types`, `private`, `scripts.build`, `scripts.test`, `scripts.type-check`, `scripts.lint`, `dependencies`, `peerDependencies` are untouched.                                                                                            | always                      |

The generated JSON must keep deterministic formatting and key order so snapshots and dry-run comparisons are stable. If the base template does not yet expose native `prepack` and `publishConfig`, implementing this setup requires that base change first (see [Relations and ordering](#relations-and-ordering)).

## Files and templates

| Target                          | Source or content                                                   | Variant condition           | Rendered                             | Notes                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------- | --------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `.releaserc`                    | Static JSON config (content below)                                  | `semantic-release selected` | No (static template)                 | Four reference channels and plugin configuration; JSON is format-independent for the ESM package.                  |
| `.github/workflows/release.yml` | Rendered GitHub Actions workflow (template and rendering map below) | `semantic-release selected` | Yes, from closed typed values        | Conditional env/lines follow resolved package manager and `typescript.enabled`, `eslint.enabled`, `husky.enabled`. |
| `README.md`                     | Structured "Releasing" section contribution (content below)         | `semantic-release selected` | Yes, through the README contribution | Added after Scripts (and after "Git hooks" when present), before License; never text-patched.                      |

### `.releaserc`

Static JSON content mirroring this repository's `.releaserc` without the `./scripts/release-commit.mjs` plugin:

```json
{
  "branches": [
    "main",
    {
      "name": "next",
      "prerelease": "rc"
    },
    {
      "name": "beta",
      "prerelease": "beta"
    },
    {
      "name": "alpha",
      "prerelease": "alpha"
    }
  ],
  "plugins": [
    [
      "@semantic-release/commit-analyzer",
      {
        "preset": "conventionalcommits",
        "releaseRules": [
          { "type": "build", "release": "patch" },
          { "type": "chore", "release": "patch" },
          { "type": "ci", "release": "patch" },
          { "type": "docs", "release": "patch" },
          { "type": "feat", "release": "minor" },
          { "type": "fix", "release": "patch" },
          { "type": "perf", "release": "patch" },
          { "type": "refactor", "release": "patch" },
          { "type": "revert", "release": "patch" },
          { "type": "style", "release": "patch" },
          { "type": "test", "release": "patch" }
        ],
        "parserOpts": {
          "noteKeywords": ["BREAKING CHANGE", "BREAKING CHANGES"]
        }
      }
    ],
    [
      "@semantic-release/release-notes-generator",
      {
        "preset": "conventionalcommits"
      }
    ],
    "@semantic-release/npm",
    "@semantic-release/github"
  ]
}
```

- Byte-for-byte the same configuration as the reference repository except the omitted `./scripts/release-commit.mjs` plugin entry and the formatting of the file. Rendering preserves JSON formatting deterministically.
- `branches` lists all four channels; semantic-release ignores channel definitions whose branches do not exist yet, so repos that start with only `main` still release from `main` and activate prerelease channels when the branches are created (official branch expansion behavior).
- `releaseRules` means every conventional commit type produces at least a patch release; `feat` produces minor; a breaking footer produces major via the parser note keywords. This matches the reference repository's documented commit-type table.
- `@semantic-release/npm` runs with the native base `publishConfig` (provenance/access/tag) and `NPM_TOKEN` from the workflow. No options object is required.

### `.github/workflows/release.yml`

Workflow template (mirrors the reference workflow structure; placeholders are resolved from closed typed maps, never user text). Lines marked with `<!-- condition -->` comments in the table below are rendered only under the listed conditions; the rendered YAML contains no comments about conditions beyond the reference's inline comments.

```yaml
name: Release to NPM

on:
  push:
    branches:
      - main # publishes to the `latest` NPM tag
      - next # publishes `x.y.z-rc.N` to the `next` NPM tag
      - beta # publishes to the `beta` NPM tag
      - alpha # publishes to the `alpha` NPM tag

env:
  NODE_VERSION: 26
  NPM_TOKEN: ${{ secrets.NPM_TOKEN }} # for `@semantic-release/npm`
  GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }} # for `semantic-release`
  HUSKY: 0 # conditional: rendered only when husky.enabled
  BUN_VERSION: latest # conditional: only when packageManager === "bun"
  BUN_LOCKFILE: bun.lock # conditional: only when packageManager === "bun"
  BUN_CACHE_PATH: ~/.bun/install/cache # conditional: only when packageManager === "bun"

jobs:
  release:
    name: Semantic Release
    runs-on: ubuntu-26.04
    permissions:
      issues: write
      contents: write
      pull-requests: write
      id-token: write # required for NPM provenance
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: ${{ env.NODE_VERSION }}
      # conditional bun block: these two steps and their env are emitted only when packageManager === "bun"
      - uses: oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2.2.0
        with:
          bun-version: ${{ env.BUN_VERSION }}
      - uses: actions/cache@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0
        with:
          path: ${{ env.BUN_CACHE_PATH }}
          key: ${{ runner.os }}-bun-${{ hashFiles(env.BUN_LOCKFILE) }}
          restore-keys: |
            ${{ runner.os }}-bun-
      # conditional: emitted only when packageManager === "pnpm"
      - run: npm install -g pnpm@11
      # conditional: emitted only when packageManager === "yarn"
      - run: npm install -g yarn@1.22.22
      - run: {{installCommand}}
      - run: {{packageManager}} run build
      # conditional: emitted only when typescript.enabled
      - run: {{packageManager}} run type-check
      # conditional: emitted only when eslint.enabled
      - run: {{packageManager}} run lint
      - run: {{packageManager}} run test
      - run: npm run release
```

The `conditional:` annotations and the Bun block comment document rendering conditions; they are not emitted into the generated YAML (the reference's inline action-version comments are kept). Rendering map (closed values; no templates use expressions or user input):

| Placeholder / block                       | Values / condition                                                                                                                                                                                                                                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `HUSKY: 0` env line                       | Rendered only when `husky.enabled` is true; omitted otherwise (avoids running Husky during CI install/publish while preserving hook skip semantics when Husky is shared). Reference always sets it; conditional rendering keeps non-Husky output minimal.                                                    |
| Bun env lines, setup-bun step, cache step | Rendered only when `packageManager === 'bun'`; the whole env/step block is included or omitted, with no conditional annotations in the rendered file.                                                                                                                                                        |
| pnpm install step                         | Rendered only when `packageManager === 'pnpm'`. Installs pnpm 11 explicitly because Node 26 no longer ships Corepack.                                                                                                                                                                                        |
| Yarn install step                         | Rendered only when `packageManager === 'yarn'`. Installs Yarn Classic 1.22.22 explicitly for the same reason.                                                                                                                                                                                                |
| `{{installCommand}}`                      | Closed map: `npm` → `npm ci`; `bun` → `bun install --frozen-lockfile`; `pnpm` → `pnpm install --frozen-lockfile`; `yarn` → `yarn install --frozen-lockfile`. Lockfiles (`package-lock.json`, `bun.lock`, `pnpm-lock.yaml`, `yarn.lock`) are expected to be committed after the first install.                |
| `{{packageManager}}`                      | Closed map: `npm` → `npm`; `bun` → `bun`; `pnpm` → `pnpm`; `yarn` → `yarn`. Used for `run build`, `run type-check`, `run lint`, and `run test`.                                                                                                                                                              |
| type-check step                           | Rendered only when `typescript.enabled`; consumes the existing `scripts.type-check` (including framework variants such as Vue's `vue-tsc --noEmit`).                                                                                                                                                         |
| lint step                                 | Rendered only when `eslint.enabled`; consumes the existing `scripts.lint`.                                                                                                                                                                                                                                   |
| test step                                 | Always rendered; consumes the selected test runner's `scripts.test`.                                                                                                                                                                                                                                         |
| build step                                | Always rendered; consumes `scripts.build` (then native base `prepack` may also run build during `npm publish`).                                                                                                                                                                                              |
| release step                              | Always `npm run release` on the Node 26 setup, matching the reference workflow and ensuring semantic-release 26's Node `>=26.13` requirement is met. `npm run` resolves the local `semantic-release` binary installed with the selected package manager, so no separate command exists for non-npm managers. |

- `fetch-depth: 0` is mandatory so semantic-release can read tags and history.
- `setup-node` deliberately omits `registry-url` (official GitHub Actions pitfall: it can conflict with semantic-release npm auth and cause `EINVALIDNPMTOKEN`).
- `permissions` grants `contents`, `issues`, and `pull-requests: write` for tags/releases/comments and `id-token: write` for npm provenance (the native `publishConfig.provenance` path and the `NPM_TOKEN` authentication path both benefit; NPM token is the chosen auth method).
- No `actions/setup-node` `cache` option is used; pnpm/yarn caches are out of scope, and Bun uses the reference cache step.
- No `ci.yml` is generated (user decision); the release workflow itself runs install, build, and the enabled checks before `semantic-release`, satisfying the CI requirement that semantic-release runs only after tests pass.
- Actions are pinned to the same commit SHAs and release comments as the reference workflow; wrap-up may update pinned SHAs uniformly if desired.

### Exactly one winner

- `.releaserc` is the single semantic-release config target owned by this feature; the template resolver must emit it at most once and resolve exactly one template (the static config above). No other feature may write `.releaserc` or a competing `release.config.*`; such a contribution fails with `Conflicting file ".releaserc"`.
- `.github/workflows/release.yml` is a single target; semantic-release is the only writer when selected. A second writer fails with `Conflicting file ".github/workflows/release.yml"`. No file is emitted when semantic-release is not selected.
- `README.md` is a structured section contribution, never a second file.

### README section

The base README template exposes structured sections; semantic-release contributes:

```markdown
## Releasing

Releases are automated with [semantic-release](https://semantic-release.org/) from `.github/workflows/release.yml`. Do not bump `version`, create tags, or write release notes by hand.

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). `feat` produces a minor release, a `BREAKING CHANGE:` footer produces a major release, and every other conventional type (`fix`, `perf`, `refactor`, `style`, `test`, `build`, `ci`, `chore`, `docs`, `revert`) produces a patch release.

| Branch  | npm tag  | Version pattern |
| ------- | -------- | --------------- |
| `main`  | `latest` | `x.y.z`         |
| `next`  | `next`   | `x.y.z-rc.N`    |
| `beta`  | `beta`   | `x.y.z-beta.N`  |
| `alpha` | `alpha`  | `x.y.z-alpha.N` |

Promote work by merging `alpha` → `beta` → `next` → `main`. Pushing to any of these branches runs the release workflow on Node.js 26; configure `NPM_TOKEN` and `GITHUB_TOKEN` repository secrets before the first release. The first release without an existing tag is `1.0.0`.
```

- The section is added after `Scripts` (and after the Husky "Git hooks" section when that feature is selected) and before `License`; section order and duplicate conflicts are enforced by the README merge (`Conflicting README section "Releasing"`).
- The section does not enumerate generated scripts or mention `prepack`/`publishConfig`; those are base-template concerns.

## Shared-document contributions

- **package.json:** Keyed contributions for `scripts.release` (`"semantic-release"`) and the six `devDependencies` entries listed above. Conflicts fail with the field or package and both values, for example `Conflicting package.json field "scripts.release"` or `Conflicting dependency "@semantic-release/npm"`; identical contributions collapse. The feature does not contribute `publishConfig`, `prepack`, `version`, or `engines` (native base-template fields per user decision).
- **.gitignore:** No contribution. semantic-release writes no tracked files; `node_modules/`, `dist/`, and `coverage/` are already ignored by the base template.
- **Git hooks:** No contribution. The setup does not add or alter Husky hook files. It consumes `husky.enabled` only to render `HUSKY: 0` in the workflow env; no hook runs semantic-release. If Husky is enabled, the existing pre-push quality hook is unaffected because the release workflow only runs on CI branches.
- **lint-staged:** No contribution. No lint-staged config or hook changes.
- **Build config:** No contribution. The workflow invokes the existing `scripts.build`; the native base `prepack` also invokes the build during `npm publish`. Rollup/Vite configs are untouched.
- **Test setup:** No contribution. The workflow invokes the existing `scripts.test` (whichever unit-testing member owns it) and conditionally `scripts.type-check`/`scripts.lint` when enabled; no test files or configs change.
- **README:** Contribute the structured "Releasing" section above. Duplicate or conflicting section fails with `Conflicting README section "Releasing"`; ordering is enforced by the README merger.
- **CI files:** `.github/workflows/release.yml` is a feature-owned file, not a shared document; second writers fail with `Conflicting file ".github/workflows/release.yml"`. `.github/workflows/ci.yml` is not generated.

## Relations and ordering

- **Requires:** Git initialization (`git` capability) and a publishable package (`private` false). Uses the shared-document merge support for `package.json` scripts/devDependencies and README sections.
- **Parent group:** belongs to the `git-workflow` parent group as the `versioning` category, sibling to the `git-hooks` category (`husky`). Both categories explicitly require `git`; neither requires the other. Parent group ordering: Git hooks prompts before Versioning prompts.
- **Category peers:** a future `changesets` (or other versioning tool) joins `versioning` as a mutually exclusive member through category membership; no pairwise conflicts are declared. The category prompt evolves from the activation confirm to a member select automatically, with a default maintained for `--yes`/non-TTY.
- **Implications:** none for other features. Selecting `semantic-release` does not auto-enable Git hooks, commitlint, linting, TypeScript, or a framework; those remain independent optional features.
- **Conflicts:** `--semantic-release` with `--no-semantic-release`; `--semantic-release` with `--no-git`; a package marked `private: true`; another feature defining `scripts.release` differently or declaring one of the six dependencies with a different range; another feature writing `.releaserc` or `.github/workflows/release.yml`; another `versioning` category member.
- **Base template interaction (user decision):** `publishConfig` (`{ "provenance": true, "access": "public", "tag": "latest" }`) and a `prepack` build script are expected to come natively from the base package scaffold, not from selecting semantic-release. They should exist in the base generated `package.json` for all packages; semantic-release relies on them (npm publish builds `dist/` and publishes with provenance/access/tag). If the base template lacks them, wrap-up must add them before this feature is considered implemented. The exact `prepack` command form is base-template-owned (propose `"<packageManager> run build"`; reference uses `"npm run build"`).
- **Git hooks / Husky interaction:** `husky` and `semantic-release` are independent siblings under `git-workflow`; both require `git`. When Husky is enabled, the workflow env renders `HUSKY: 0` so install/publish lifecycles do not install or run hooks in CI. semantic-release adds no hook contributions and Husky adds no release behavior. If Husky's pre-push quality hook runs tests/type-check/lint locally, those script names remain the ones the workflow consumes.
- **Commitlint (future dossier):** semantic-release requires Conventional Commits and ships `conventionalcommits` presets; a future Commitlint setup using `@commitlint/config-conventional` aligns with the same commit format. No dependency or config coupling is required; semantic-release works without Commitlint and Commitlint does not gate semantic-release beyond commit-message validity.
- **TypeScript interaction:** reads `typescript.enabled` only to add `<packageManager> run type-check` to the workflow; consumes the existing script (including framework variants such as Vue's `vue-tsc --noEmit`). No dependencies or configs are shared with TypeScript.
- **ESLint interaction:** reads `eslint.enabled` only to add `<packageManager> run lint` to the workflow; consumes the existing script. No config changes.
- **React / Vue interaction:** none beyond consuming their contributed build/test/type-check scripts in the workflow. No source, build, peer dependency, or ESLint changes.
- **Test-runner interaction:** none beyond consuming the selected runner's `scripts.test` in the workflow (node-test, bun-test, Vitest, or Jest). The workflow runs tests before semantic-release on every release branch.
- **Package manager interaction:** the workflow's install command, run commands, and optional Bun setup/cache are rendered from the resolved package-manager enum; the release step is always `npm run release` on Node 26 (reference). Local `scripts.release` remains `"semantic-release"` and works with the selected manager's local binary (verified `bun run release` dry-run on Bun 1.4.5).
- **Prompt order and category/group order:** proposed `... → package manager → unit-testing runner → unit-testing.location → git → husky.enabled → husky.hooks → versioning.enabled → description → keywords → author → install`. `git` must precede both Git hooks and Versioning; Git hooks precedes Versioning. Wrap-up reconciles the exact placement with all dossiers.
- **Derived values:** `.releaserc`, workflow file, `release` script, six dependencies, and README section follow `semantic-release` selection; workflow env/steps follow `husky.enabled`, `typescript.enabled`, `eslint.enabled`, and `packageManager`. No configuration is derived from commitlint or frameworks beyond existing script names.

## Commands and post-install

- No scaffold-time command is added. The command sequence stays `git init` (when enabled) followed by `<manager> install` (when enabled). semantic-release is never run during scaffolding; no `prepare` contribution is added by this feature.
- Files are written before commands: `.releaserc`, `.github/workflows/release.yml`, and `package.json` (with `scripts.release` and devDependencies) exist before install. The native base `prepack` and `publishConfig` exist regardless of this feature.
- Generated scripts:
  - `release`: `semantic-release` — runs locally only against CI/`--no-ci` with credentials and a configured remote; outside CI semantic-release auto-runs in dry-run mode. Local release requires Node.js `>=26.13` for the installed semantic-release 26 packages.
  - All other scripts (`build`, `test`, `prepack`, `type-check`, `lint`, etc.) are unchanged and owned by their features.
- In GitHub Actions:
  - Checkout with `fetch-depth: 0` provides history/tags and the `origin` remote (semantic-release resolves `repositoryUrl` from `package.json#repository` when present, otherwise from `git origin`; the base template has no `repository` field, so Actions' origin is used).
  - Install runs with the selected manager; build runs; type-check runs if TypeScript is enabled; lint runs if ESLint is enabled; test always runs; then `npm run release`.
  - `NPM_TOKEN` (repository/org secret) authenticates `@semantic-release/npm`; `GITHUB_TOKEN` authenticates `@semantic-release/github` and push/tag operations; `id-token: write` supports provenance. No branch protection bypass or app token is configured because there is no release commit.
  - With no previous tag, the first successful release is `1.0.0` (verified). Subsequent releases follow the release rules.
  - No release commit is pushed; `package.json#version` in the repository remains the scaffolded value. The npm tarball and GitHub release carry the computed version.
- If install is declined (`--no-install`): generated files are valid; `<manager> run release` fails with the missing-binary error until dependencies are installed, and the workflow will install them in CI. README documents install and secrets. Next-step output should mention committing/pushing and configuring secrets; deferred to wrap-up.
- If Git is declined or unavailable: the setup is rejected (see [Edge cases](#edge-cases)); no files or workflow are written and no semantic-release commands run. If Git is initialized but no remote exists, files are still written; local `semantic-release` fails verifying the remote (`git ls-remote`), and the workflow works once pushed to GitHub.
- After generation, dry-run output lists `.releaserc` and `.github/workflows/release.yml` plus the package/README changes; it writes nothing, spawns nothing (no semantic-release, `git ls-remote`, or npm), and keeps only the normal `git init`/`<manager> install` commands.

## Edge cases

- **Category activation, singleton auto-selection, and requirement resolution:** `versioning` is optional and inactive by default; activating it (`versioning.enabled = true` or `--semantic-release`) auto-selects the single `semantic-release` member with no member-choice prompt. With Git disabled, the category is unavailable; interactive runs hide the prompt and force it inactive, while `--semantic-release --no-git` fails with `Conflicting options: --semantic-release and --no-git`. With a private package (name collision marked private), the category is unavailable/forced inactive and `--semantic-release` fails with `Semantic Release requires a publishable package; "<packageName>" is marked private`. If a future second versioning member joins, the activation prompt becomes the category's single-select and category exclusivity handles conflicts automatically.
- **`--yes`, explicit flags, and non-TTY:** `--yes` alone leaves the category inactive and preserves current output. `--semantic-release --yes` activates the category, auto-selects semantic-release, and uses the fixed config/workflow; it requires Git enabled (true by default with `--yes`) and a non-private package. `--no-semantic-release` forces inactive. `--semantic-release --no-semantic-release` errors with `Conflicting options: --semantic-release and --no-semantic-release`. `--semantic-release --yes --no-git` errors with `Conflicting options: --semantic-release and --no-git`. `--semantic-release --yes` with a taken package name marked private errors with the private-package error. A non-TTY run without `--yes` keeps the existing actionable error; a non-TTY run with `--yes --semantic-release` works with no prompts and generates deterministic files.
- **Dependencies not installed:** generated files remain valid; `release` fails until install runs. Workflow installs dependencies before releasing. The declared dependency set resolves cleanly on Bun, npm, and pnpm as verified; engine warnings occur on Node <26.13.
- **Git declined or unavailable (including versioning setups):** rejected as above; no dormant setup is written. Git initialization failure during apply propagates the existing apply error before install; no semantic-release fallback runs. Git initialized but without a remote: generation succeeds, local release verification fails until an `origin`/`repositoryUrl` is configured, and the GitHub Actions workflow supplies the remote/credentials in CI.
- **Private package fallback:** rejected for semantic-release selection (user decision). If the user keeps a taken name as private interactively, the versioning prompt is not offered; passing `--semantic-release` fails with the private-package error. This avoids generating a publish workflow that silently skips npm publishing (`@semantic-release/npm` would skip publish for private packages).
- **Module system and package manager differences:** generated package is ESM; `.releaserc` is JSON and format-independent; semantic-release 26 and plugins are ESM packages. Workflow renders closed commands for npm, Bun, pnpm, and Yarn: lockfile install commands, manager-prefixed `run build/type-check/lint/test`, and Bun setup/cache only for Bun; pnpm/yarn are installed via `npm install -g` because Node 26 has no Corepack. The release step runs `npm run release` on Node 26 for every manager (reference), resolving the locally installed semantic-release binary. `@semantic-release/npm` uses the npm CLI bundled with the plugin for `npm version`/`npm publish`, so no package-manager-specific publish path is needed.
- **Node engine divergence:** semantic-release 26 and its plugin majors require Node.js `>=26.13` (`@semantic-release/github@12.0.11` also requires `^22.14 || >=24.10`; conventionalcommits 10 requires `>=22`), while the base template declares `engines.node >=20.17.0` and `engines.bun >=1.1.0`. Local installs on older Node lines may warn or fail under strict engines; the workflow pins Node 26 via `NODE_VERSION: 26` and `actions/setup-node`. This feature leaves `engines` unchanged; wrap-up reconciles the base engine floor (also raised by ESLint/Vitest dossiers). semantic-release is a release tool; runtime engine floors for consumers are unaffected.
- **Plugin version drift:** semantic-release 26.0.2 pairs with commit-analyzer 14, release-notes-generator 15, npm 14, github 12, and conventionalcommits 10. `@semantic-release/github@13.0.0` (latest) requires the new core peer and is not yet paired; keep `^12.0.11` until semantic-release updates its dependency. The official plugin docs say default plugins should not be installed separately; this setup declares them per the user decision (reference plugin list) with majors aligned to semantic-release 26 to avoid the mixed-version conflict risk. Recheck ranges when upgrading semantic-release or when `3.0`/next plugin majors ship.
- **No release commit / stale repository version:** `package.json#version` in the repository stays at `0.1.0`; `@semantic-release/npm` updates it only in the CI working tree before publishing, then publishes and tags; no commit is pushed (no `scripts/release-commit.mjs`, no `@semantic-release/git`). Branch protection therefore does not block releases, but contributors should not expect the repository's `package.json` to match the latest release. README states semantic-release owns versions.
- **First release and existing tags:** with no previous Git tag, the first release is `1.0.0` regardless of whether the first commit is `fix` or `feat` (verified); the scaffolded `0.1.0` is not used as a baseline. If a package was previously published manually, the last published commit must be tagged `v<version>` in the release branch history (official docs).
- **GitHub Actions specifics:** actions are pinned to the reference commits; `fetch-depth: 0` is required; `registry-url` is not set in `setup-node`; `GITHUB_TOKEN`/`NPM_TOKEN` must be configured; the GitHub plugin requires `contents`, `issues`, and `pull-requests: write` permissions plus a token with repository access; default `GITHUB_TOKEN` releases do not trigger other `release` workflows. The workflow triggers on `main`, `next`, `beta`, and `alpha`; missing branches are simply never triggered.
- **Husky in CI:** when Husky is enabled, `HUSKY: 0` is rendered in the workflow env so `bun install`/`npm publish` lifecycles do not install or run hooks in CI; locally, `prepare: husky` and hooks remain unchanged. No release commit means hooks are not bypassed or triggered by semantic-release.
- **Base-template native `prepack`/`publishConfig`:** per user decision, these come natively from the base scaffold, not from semantic-release selection. If a generated project has native `prepack`, `npm publish` runs the build; the workflow's build step ensures `dist/` exists before checks and release even before publish. `publishConfig.provenance` + `id-token: write` enable provenance with the `NPM_TOKEN` path; trusted publishing is not the chosen workflow path (README may document it as an alternative).
- **Conflicting or missing features:** another feature defining `scripts.release`, declaring any of the six dependencies with a different range, writing `.releaserc`/`.github/workflows/release.yml`, or another `versioning` member conflicts through the documented errors/category model. ESLint, TypeScript, React, Vue, test runners, Husky, and commitlint compose without additional conflicts; only script consumption and the conditional `HUSKY: 0` env apply. No other current dossier writes `.github/` or defines `scripts.release`.

## Acceptance criteria

- **Minimal generated project:** `create-js-pkg demo --semantic-release --yes --no-install` (Git enabled by the `--yes` default; publishable name) creates `.releaserc` with the exact four-channel and plugin/releaseRules configuration above (no `./scripts/release-commit.mjs` entry), `.github/workflows/release.yml` with the checkout/setup-node/install/build/test/release steps for the selected manager and no conditional type-check/lint/Husky env when those features are disabled, `package.json` with `scripts.release = "semantic-release"` and exactly the six devDependencies (`semantic-release ^26.0.2`, `@semantic-release/commit-analyzer ^14.0.0`, `@semantic-release/release-notes-generator ^15.0.1`, `@semantic-release/npm ^14.0.0`, `@semantic-release/github ^12.0.11`, `conventional-changelog-conventionalcommits ^10.4.1`), unchanged `version`, and a `README.md` with the "Releasing" section. No `.github/workflows/ci.yml`, no `scripts/release-commit.mjs`, and no `publishConfig`/`prepack` contribution from this feature (the base template provides those natively).
- **Default stays unchanged:** `create-js-pkg demo --yes --no-install` and `--no-semantic-release --yes --no-install` produce exactly the current vanilla JavaScript tree, scripts, and `package.json`, with no `.releaserc` and no `.github/` files.
- **Generated project works:** after install with Bun, npm, or pnpm, the declared plugins load and `semantic-release --dry-run --no-ci` (with a configured remote/`--repository-url` and a local bare remote or fake) analyzes the reference release rules, generates notes, and reports the expected next version (`1.0.0` with no tag; `feat` minor, other types patch, breaking footer major on later releases). The rendered workflow is valid YAML for every package-manager × TypeScript × ESLint × Husky combination, contains `fetch-depth: 0`, `NODE_VERSION: 26`, permissions including `id-token: write`, `NPM_TOKEN`/`GITHUB_TOKEN` env, no `registry-url`, and the expected manager-specific install/run commands.
- **Combined with related features:** `--typescript` adds `<pm> run type-check`; `--eslint` adds `<pm> run lint`; both add them in build → type-check → lint → test → release order. `--husky` adds `HUSKY: 0` to env; without Husky the env line is absent. Package-manager variants render `npm ci`/`bun install --frozen-lockfile`/`pnpm install --frozen-lockfile`/`yarn install --frozen-lockfile`, manager-prefixed run commands, and Bun setup/cache only for Bun; release is always `npm run release`. Shared-document merges preserve other features' scripts, dependencies, README sections, and build config; conflicts in `scripts.release`, any of the six dependency ranges, `.releaserc`, `.github/workflows/release.yml`, or the README "Releasing" section throw the documented errors.
- **Category, Git, and private behavior:** interactive activation prompt defaults false and is hidden when Git is declined or the package is private; `--semantic-release` activates the singleton category without a member-choice prompt; `--semantic-release --no-git` fails with `Conflicting options: --semantic-release and --no-git`; `--semantic-release --no-semantic-release` fails with the pair conflict; `--semantic-release --yes` with a taken name marked private fails with the private-package error; `--yes --semantic-release` generates the expected files with no prompts.
- **Dry-run output:** `create-js-pkg demo --dry-run --semantic-release --yes --no-install` lists `.releaserc`, `.github/workflows/release.yml`, and the changed existing files, adds no extra commands (only `git init`), writes nothing, and spawns nothing (no semantic-release, npm, git ls-remote, or build).
- **Automated tests:** unit tests cover category `versioning` metadata/optional activation/singleton auto-resolution, prompt gating on `git` and private packages, `--semantic-release`/`--no-semantic-release` parsing and conflicts, `--no-git` conflict, `--yes`/non-TTY variants, private-package rejection, static `.releaserc` rendering, workflow rendering across all package managers and TypeScript/ESLint/Husky combinations, package.json `release`/devDependencies merge and conflicts, file-conflict errors for `.releaserc`/workflow, README section merge/conflict, and variant-winner errors. Integration tests generate projects with semantic-release alone and combined with TypeScript/ESLint/Husky and each package manager, assert deterministic file trees/JSON/YAML content, run plugin loading dry-runs with local bare remotes/fakes, and verify no files or processes run in dry-run.

## Open questions

None remaining after the design session:

- Scope: `.releaserc` + `package.json` release script/dependencies + README "Releasing" + `.github/workflows/release.yml`; no separate `ci.yml`.
- Installation: local devDependency, reference plugin list declared explicitly (six packages with semantic-release 26-aligned ranges), `scripts.release = "semantic-release"`.
- Branch model: reference four channels (`main` latest, `next` rc, `beta`, `alpha`) and matching workflow triggers.
- Release commit: none (no `scripts/release-commit.mjs`, no `@semantic-release/git`); repository `package.json#version` stays scaffolded.
- Version/Node: semantic-release `^26.0.2` with aligned plugin majors and workflow Node 26; generated `engines` unchanged here (wrap-up reconciles base engine floors).
- npm auth: `NPM_TOKEN` secret + `GITHUB_TOKEN` + `id-token: write` provenance (reference path); trusted publishing may be documented as an alternative but not rendered.
- Private packages: rejected with an actionable error.
- `publishConfig` and `prepack`: native base-template data (user decision), not semantic-release contributions; wrap-up/base template must provide them (expected `{ provenance: true, access: "public", tag: "latest" }` and build-before-pack script).
- Prompts: only the category activation confirm; no feature follow-up prompts for fixed configuration.

## Wrap-up handoff

- **Shared wiring or registry edits deferred to wrap-up:**
  - Add the semantic-release feature descriptor, `.releaserc` and `.github/workflows/release.yml` templates, and mirrored tests at the contract-defined paths; this session adds only this dossier.
  - Introduce the `git-workflow` parent group and `versioning` optional category with member `semantic-release`, activation prompt `versioning.enabled` (becomes member select when more members exist), defaults for `--yes`/non-TTY (inactive), and Git-capability/private-package gating.
  - Register `--semantic-release` / `--no-semantic-release` in `src/args.ts` and `HELP_TEXT`, including pair and `--no-git` conflicts, private-package rejection, and non-TTY behavior; update `README.md` options and examples.
  - Add structured merge support for `package.json` (`scripts.release`, six `devDependencies`, identical-range collapse), README "Releasing" section, and workflow-file ownership/conflict errors; render workflow conditionals from closed typed maps over `packageManager`, `typescript.enabled`, `eslint.enabled`, and `husky.enabled`.
  - Ensure `git init` remains before install; update next-step output (commit/push, configure `NPM_TOKEN`/`GITHUB_TOKEN`) and dry-run listing for `.releaserc` and `.github/workflows/release.yml` without spawning anything.
  - Update `.agents/context/architecture.md`, `docs/architecture.md`, `docs/specs/`, `docs/releasing.md`/README once implemented; link this dossier from tooling docs and mark status `implemented` only after acceptance criteria pass.
- **Cross-tool reconciliation needed:**
  - Base template / wrap-up decision: add native `prepack` (build before pack; propose `<packageManager> run build` or reference `npm run build`) and native `publishConfig` (`{ provenance: true, access: "public", tag: "latest" }`) to the generated `package.json` for all packages (user decision), so semantic-release does not contribute them. Evaluate impact on non-semantic-release projects and manual npm publishes.
  - Base engines: semantic-release 26 requires Node `>=26.13`, matching the reference workflow's Node 26; reconcile with ESLint (`node >=22`), Vitest (`^22.12 || ^24 || >=26`), Vite (`^20.19 || >=22.12`), and TypeScript's `@types/node`/`tsx` notes. This dossier leaves `engines` unchanged.
  - Husky: place `versioning` after `git-hooks` in the `git-workflow` group after the `git` prompt; render `HUSKY: 0` in the release workflow when `husky.enabled`; keep hook files unchanged. Reconcile prompt order with the moved Git prompt in the Husky dossier.
  - Commitlint (future dossier): align its conventional config with semantic-release's `conventionalcommits` presets and release rules; no shared dependencies or hook wiring required.
  - TypeScript / ESLint / React / Vue / test runners: workflow consumes `scripts.build`, `scripts.type-check` (when TypeScript), `scripts.lint` (when ESLint), and `scripts.test` (always); keep script names stable across combinations (including Vue's `vue-tsc` type-check and test-framework variants). No dossier-level changes needed.
  - Package managers and workflow: reconcile the rendered workflow commands and setup steps per manager (pnpm/yarn via npm global because Node 26 lacks Corepack; Bun setup/cache env; lockfile names) with the base README's install instructions and any future CI dossier that might also write `.github/workflows/*`.
  - Plugin ranges: keep the six declared packages' majors aligned with semantic-release 26.0.2 (and `@semantic-release/github` on 12.x); recheck when semantic-release updates to github 13/core peers or publishes a new major, and confirm the reference repository's plugin list should not be copied with its older 25-era ranges. Note the official recommendation against installing default plugins separately versus the chosen reference list.
  - README section ordering: place "Releasing" after "Scripts" (and Husky's "Git hooks") and before "License"; enforce section conflicts.
- **Blockers:**
  - No accepted composable-feature contract exists yet: specs [0001](../specs/0001-scaffolding-mvp.md) and [0002](../specs/0002-guided-prompts.md) and ADRs [0001](../adr/0001-scaffolding-architecture.md)–[0003](../adr/0003-guided-prompts-and-git-identity.md) describe one fixed `vanilla-js` template. Implementation must wait for that contract and stays `designed` until then.
- **Suggested atomic commits:**
  1. `docs(tooling): design Semantic Release tool setup`
  2. `feat(tools): add Semantic Release feature descriptor and config templates` (with rendering and merge tests)
  3. `feat(cli): add versioning category, Semantic Release flag, and activation prompt` (with args, gating, conflict, and non-TTY tests)
  4. `feat(scaffold): render Semantic Release package, README, and release workflow contributions` (with workflow matrix and generated-output integration tests)
  5. `docs: document the Semantic Release setup` (README, architecture map, spec updates, dossier status)
