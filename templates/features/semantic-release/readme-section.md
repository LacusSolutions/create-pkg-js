## Releasing

Releases are automated with [semantic-release](https://semantic-release.org/) from `.github/workflows/release.yml`. Do not bump `version`, create tags, or write release notes by hand.

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). `feat` produces a minor release, a `BREAKING CHANGE:` footer produces a major release, and every other conventional type (`fix`, `perf`, `refactor`, `style`, `test`, `build`, `ci`, `chore`, `docs`, `revert`) produces a patch release.

| Branch  | npm tag | Version pattern |
| ------- | ------- | --------------- |
| `main`  | `latest` | `x.y.z`         |
| `next`  | `next`   | `x.y.z-rc.N`    |
| `beta`  | `beta`   | `x.y.z-beta.N`  |
| `alpha` | `alpha`  | `x.y.z-alpha.N` |

Promote work by merging `alpha` → `beta` → `next` → `main`. Pushing to any of these branches runs the release workflow on Node.js 26; configure `NPM_TOKEN` and `GITHUB_TOKEN` repository secrets before the first release. The first release without an existing tag is `1.0.0`.
