# 0002 — Guided prompts and package metadata

- **Status:** Accepted
- **Date:** 2026-12-11
- **Decisions:** [ADR 0003](../adr/0003-guided-prompts-and-git-identity.md)

## Summary

Make the interactive flow self-explanatory: each question names the field it fills, emphasizes that field with color, and offers the most useful default. Add `keywords` as package metadata, and default the author to the global Git identity in the form `Name <email>`.

This builds on the contract in [spec 0001](./0001-scaffolding-mvp.md); everything not changed here still applies.

## Goals

- Verbose question copy that stays readable without color.
- A highlighted field name inside each question.
- Author default from `git config --global`, formatted `Name <email>`.
- Email validation when the author includes an address.
- `keywords` collected interactively, settable with a flag, and written to `package.json`.
- Every prompt remains skippable with a flag or `--yes`.

## Non-goals

- Selecting or validating scoped authors beyond `Name <email>`.
- Reading repository-local Git configuration; only the global configuration is used.
- Editing keywords after scaffolding.
- Changing the taken-name warning or decision prompt beyond their copy.

## CLI contract

A new value option joins the existing table:

| Option                  | Behavior                         |
| ----------------------- | -------------------------------- |
| `-k, --keywords <list>` | Comma-separated package keywords |

`--keywords` accepts `--keywords value` and `--keywords=value`, rejects a missing value like the other value options, and is trimmed, split on commas, deduplicated, and stripped of empty entries.

## Prompts

Prompts run only for values flags did not provide and only when `--yes` is absent. Order:

1. Package name.
2. Description.
3. Keywords (optional).
4. Author (optional).
5. Package manager.
6. Whether to install dependencies.
7. Whether to initialize Git.

Each message names and highlights its field. With color enabled the field is bold cyan; without color the question is unchanged. Representative copy:

```text
What's the package name?
Provide a description for the package.
(optional) Define keywords for the package, separated by commas.
(optional) Who is the author of the package?
Which package manager should the project use?
Install dependencies now?
Initialize a Git repository?
```

The taken-name warning and `How do you want to proceed?` keep their current behavior.

## Author identity

- When `--author` is absent, the CLI reads `git config --global --get user.name` and `user.email`.
- Both set: the default is `Name <email>`.
- Only a name: the default is the name.
- Only an email: the default is `<email>`.
- Neither, an unset key, or Git unavailable: the default is empty, and the prompt stays optional.
- `--yes` uses the same default when `--author` is absent.
- The prompt validates the answer: an empty value is allowed; a value containing `<` or `>` must be `Name <email>` with a plausible email address; a value without angle brackets is accepted as a name.

Email plausibility: a non-empty local part, `@`, a non-empty domain, and a dot in the domain. This is a UX check, not RFC 5322 validation.

## Keywords

- The prompt accepts a comma-separated list and stores a trimmed, deduplicated array; an empty answer yields `[]`.
- `--keywords` takes precedence over the prompt.
- `--yes` without `--keywords` yields `[]`.
- `package.json` gains `"keywords": [...]` only when the array is non-empty.

## Generated `package.json`

```json
{
  "name": "demo",
  "version": "0.1.0",
  "description": "A JavaScript package.",
  "keywords": ["cli", "scaffold"],
  "author": "Ada Lovelace <ada@example.com>",
  "license": "MIT"
}
```

The `keywords` line is omitted when the list is empty. Every other generated field is unchanged.

## Error cases

- Invalid author submitted to the prompt: the prompt shows the validation message and asks again.
- `--keywords` without a value: `Missing value for --keywords`, like every other value option.
- Git lookup failure: not an error; the default is empty.

## Acceptance criteria

- Every interactive prompt uses the verbose copy above; the field name is emphasized when color is enabled.
- The author prompt defaults to `Name <email>` when the global Git identity has both values, to the name or the email alone when only one is set, and to empty otherwise.
- Submitting `Ada Lovelace <ada@example.com>` succeeds; submitting `Ada Lovelace <ada>` fails with a validation message; submitting `Ada Lovelace` succeeds.
- `--yes` writes the Git identity as the author when `--author` is absent.
- `-k, --keywords cli, scaffold` writes `["cli", "scaffold"]`; an empty answer omits the field.
- `--help` and the README document `--keywords`.
- `bun run gate` passes on both runtimes.
