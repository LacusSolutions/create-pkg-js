# <Tool name> setup

- **Slug:** `<slug>`
- **Status:** `designed` | `implemented` | `blocked`
- **Kind:** language | linter | formatter | git-hook | framework | build | test | docs | other
- **Requires:** `<slug>` / none
- **Conflicts with:** `<slug>` / none
- **Last verified:** YYYY-MM-DD

## Purpose

What the user gets when selecting this setup, and what is deliberately out of scope.

## References

Official documentation links, exact package versions checked, and any compatibility constraints.

## Prompts

| Id  | Type | Message | Options / default | Shown when | `--yes` value | Flag |
| --- | ---- | ------- | ----------------- | ---------- | ------------- | ---- |
|     |      |         |                   |            |               |      |

Note which answers are derived from context instead of asked, and why.

## Package changes

### Dependencies

| Package | Range | Field | Reason |
| ------- | ----- | ----- | ------ |
|         |       |       |        |

### package.json fields and scripts

| Field or script | Value | Merge rule | Condition |
| --------------- | ----- | ---------- | --------- |
|                 |       |            |           |

## Files and templates

| Target | Source or content | Variant condition | Rendered | Notes |
| ------ | ----------------- | ----------------- | -------- | ----- |
|        |                   |                   |          |       |

For targets with variants, state which condition must be true and how "exactly one winner" is enforced.

## Shared-document contributions

- **package.json:**
- **.gitignore:**
- **Git hooks:**
- **lint-staged:**
- **Build config:**
- **Test setup:**
- **README:**

State the merge behavior and the error when a contribution conflicts.

## Relations and ordering

Requires, implications, conflicts, prompt order, and configuration derived from other feature answers.

## Commands and post-install

Scripts, hooks, prepare steps, and any command ordering. Describe behavior when install or Git initialization is declined.

## Edge cases

- `--yes`, explicit flags, and non-TTY:
- Dependencies not installed:
- Git declined or unavailable:
- Module system and package manager differences:
- Conflicting or missing features:

## Acceptance criteria

- Minimal generated project:
- Combined with related features:
- Dry-run output:
- Automated tests:

## Open questions

Anything still undecided or blocked; write `none` when resolved.

## Wrap-up handoff

- Shared wiring or registry edits deferred to wrap-up:
- Cross-tool reconciliation needed:
- Blockers:
- Suggested atomic commits:
