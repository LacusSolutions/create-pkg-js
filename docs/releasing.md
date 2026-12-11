# Releasing

Releases are automated with **semantic-release**. Do not bump versions, create tags, or edit release notes by hand.

## Channels

| Branch  | npm tag  | Version pattern |
| ------- | -------- | --------------- |
| `main`  | `latest` | `x.y.z`         |
| `next`  | `next`   | `x.y.z-rc.N`    |
| `beta`  | `beta`   | `x.y.z-beta.N`  |
| `alpha` | `alpha`  | `x.y.z-alpha.N` |

Work moves up the channels: `alpha` → `beta` → `next` → `main`. `alpha` is the integration branch where feature work lands; `beta` and `next` are stabilization and release-candidate channels that only receive merges from the channel below; `main` receives merges from `next` and publishes the stable line.

Promote with merge commits, not cherry-picks, so the promoted commits and tags stay reachable. While `1.0.0` is unreleased, promotions keep the `1.0.0` base and increment the next channel's counter: `1.0.0-alpha.4` promoted to `beta` becomes `1.0.0-beta.1`, then `1.0.0-rc.1`, then `1.0.0` on `main`. After a stable release, merge `main` back into `alpha` so the next cycle bases on the released version.

## Commit types and releases

| Commit type                                    | Release |
| ---------------------------------------------- | ------- |
| `feat`                                         | minor   |
| `fix`, `perf`, `refactor`, `docs`, `test`, ... | patch   |
| `BREAKING CHANGE:` footer                      | major   |

Use `type(scope): subject`, for example `feat(cli): add package name prompt`. The scope is optional.

## Pipeline

`release.yml` runs on every push to `main`, `next`, `beta`, and `alpha`:

1. Install dependencies and build the bundle.
2. Run type-check, lint, and tests.
3. Run `semantic-release`:
   - analyze commits and compute the next version;
   - generate release notes;
   - publish to npm (with provenance);
   - run `scripts/release-commit.mjs` to commit the `package.json` version bump;
   - create the Git tag and GitHub release.

The version commit happens only after every publish plugin succeeds, so a failed publish leaves no release commit.

## What not to edit

- `package.json#version` — semantic-release writes it.
- Git tags and GitHub releases — semantic-release creates them.
- Generated release notes and changelogs — semantic-release owns them.

## Verifying locally

Run the same checks CI does before pushing:

```bash
bun run gate
```

`bun run release` is for maintainers with the required npm and GitHub credentials and Node.js 24+.

## CI

`.github/workflows/ci.yml` runs on every push and covers type-check, lint, tests, a build, a CLI smoke test on Node.js and Bun, a tarball-content check, and a publishing dry-run. A change is not green until this workflow passes.
