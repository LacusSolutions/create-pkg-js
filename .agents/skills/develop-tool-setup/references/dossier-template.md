# <Tool name> setup

- **Slug:** `<slug>`
- **Status:** `designed` | `implemented` | `blocked`
- **Kind:** language | linter | formatter | git-hook | framework | build | test | versioning | docs | other
- **Category:** `<category-id>` / none (standalone add-on)
- **Parent group or category:** `<id>` / none
- **Requires (features or capabilities):** `<id>` / none
- **Conflicts with:** `<id>` / none
- **Last verified:** YYYY-MM-DD

## Purpose

What the user gets when selecting this setup, and what is deliberately out of scope.

## References

Official documentation links, exact package versions checked, and any compatibility constraints.

## Category and selection

- **Category metadata (if new):** id, label, description, required/optional, parent group, ordered members.
- **Mutual exclusion:** which members share the category and in what display order.
- **Activation and requirements:** what enables this feature, required features/capabilities, whether requirements auto-enable or reject, and conflicts.
- **Defaults:** default member, including context-derived defaults and `--yes` behavior.
- **CLI mapping:** flags for category selection and non-TTY behavior.
- **Replacement behavior:** base files or scripts this feature replaces, if any.

## Prompts

| Id  | Type | Message | Options / default | Shown when | `--yes` value | Flag |
| --- | ---- | ------- | ----------------- | ---------- | ------------- | ---- |
|     |      |         |                   |            |               |      |

Note which answers are derived from context instead of asked, and why. Category selection prompts are separate from feature follow-up prompts.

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

Explicit feature or capability requirements (not category IDs), implications, conflicts, prompt order, category/group prompt order, and configuration derived from other feature answers.

## Commands and post-install

Scripts, hooks, prepare steps, and any command ordering. Describe behavior when install or Git initialization is declined.

## Edge cases

- Category activation, singleton auto-selection, and requirement resolution:
- `--yes`, explicit flags, and non-TTY:
- Dependencies not installed:
- Git declined or unavailable (including hooks and versioning setups):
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
