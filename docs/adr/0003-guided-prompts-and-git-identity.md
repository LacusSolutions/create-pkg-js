# 0003 — Guided prompts, Git identity, and keywords

- **Status:** Accepted
- **Date:** 2026-12-11
- **Spec:** [Guided prompts and package metadata](../specs/0002-guided-prompts.md)

## Context

The MVP prompts are terse (`Package name`, `Package description`, `Author (optional)`) and offer no default for the author. Users must retype their name and email, and the generated `package.json` has no `keywords` field. The prompt library renders any string it is given, so colored copy is possible, but the project isolates `picocolors` behind `src/lib/colors.ts` and must not import it from the interaction flow.

Reading the author default requires the global Git configuration. `CommandRunner` can only run commands to completion with inherited stdio; it cannot return the stdout the identity lookup needs.

## Decision

- **Prompt copy lives in `src/scaffold/prompts.ts` and receives the `Colors` contract.** Each question names its target field and wraps that field in `bold(cyan(...))`. Color is emphasis only: the plain text remains a complete question.
- **The author defaults to the global Git identity.** A new `src/scaffold/git-identity.ts` reads `git config --global --get user.name` and `user.email` and formats them as `Name <email>`. A missing key, an unset value, or a missing Git installation yields an empty value instead of failing the run. An invalid email is dropped rather than offered as a default.
- **`CommandRunner` gains `capture`.** It runs a command and returns stdout, so the identity lookup stays behind the existing process boundary instead of adding another `execa` wrapper. `calls`-style behavior stays on `run`.
- **Keywords are a first-class package field.** `PackageConfig.keywords` is a string array, collected from a comma-separated prompt or `-k, --keywords <list>`, deduplicated, and rendered into `package.json` only when non-empty. The template emits them through a pre-serialized `keywordsProperty`, mirroring `privateProperty`, so the renderer keeps supporting raw and JSON-escaped strings only.
- **`--yes` uses the Git identity** when `--author` is absent, matching the interactive default.

## Consequences

- Prompt assertions in tests must account for the emphasis markers; fakes inject a `Colors` implementation rather than relying on terminal detection.
- A non-interactive `--yes` run now spawns up to two `git config` reads. They are local, fast, and failures are swallowed.
- Generated projects gain an optional `keywords` line. Projects without keywords keep the manifest unchanged.
- New interactive behavior stays skippable in automation: every prompt has a flag or a `--yes` default.

## Alternatives considered

- **Hard-code ANSI escapes in prompt messages.** Rejected: bypasses the `Colors` boundary and cannot be disabled consistently.
- **Read Git config with a separate adapter module.** Rejected: it would duplicate the `execa` boundary for one lookup; `capture` extends the existing contract.
- **Always write `"keywords": []`.** Rejected: adds noise to manifests that have no keywords.
- **Add a template `{{json:array}}` filter.** Rejected: the pre-serialized property keeps the renderer's value type unchanged, following `privateProperty`.
