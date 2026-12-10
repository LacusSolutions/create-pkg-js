# Git and release rules

## Branches

- `main` is stable and publishes the `latest` npm tag.
- `next` is the prerelease channel and publishes `x.y.z-next.N` under the `next` tag. It is intentionally ahead of `main`; do not force-sync it.
- Branch feature work from the current integration branch and target that branch in the pull request.

## Commits

- **Atomic commits.** Every commit contains one logical change.
  - Keep a behavior change and its tests together; keep unrelated refactors, formatting, and documentation in separate commits.
  - Each commit must stand on its own: it builds, passes `type-check`, `lint`, and `test`, and can be reverted without pulling in unrelated work.
  - Split a task that spans several concerns into a sequence of commits in dependency order.
  - Review `git diff --cached` before committing and stage explicit paths instead of `git add .`.
- Format: `type(scope): subject`. The scope is optional.
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- `feat` produces a minor release; a `BREAKING CHANGE:` footer produces a major release; every other type produces a patch.
- Use `bun run commit` for the interactive prompt, or write the message directly.
- Hooks: `pre-commit` runs `lint-staged`, `commit-msg` runs `commitlint`, and `pre-push` runs the harness check, `type-check`, and `test`. Fix failures instead of bypassing them.

## Release ownership

- semantic-release calculates the version, publishes to npm, creates the tag and release notes, and commits the version bump through `scripts/release-commit.mjs`.
- Never bump `version`, create release tags, or edit changelogs and generated notes by hand.
- CI lives in `.github/workflows/ci.yml`; releases run from `.github/workflows/release.yml`.

## Pull requests

- Include tests and documentation for behavior changes.
- Run `bun run gate` and make it green before requesting review.
- Describe breaking changes and migration steps in the pull request before implementation.
