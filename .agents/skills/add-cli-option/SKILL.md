---
name: add-cli-option
description: Add, change, or remove a create-js-pkg CLI flag end to end — parser, help text, interaction flow, tests, public exports, and docs. Use when a task touches CLI arguments or options.
---

# Add or change a CLI option

## Read first

- `.agents/rules/core.md`
- `.agents/standards/cli.md`
- `.agents/standards/typescript.md`
- `.agents/standards/testing.md`
- `.agents/context/architecture.md`

## Steps

1. **Define the contract.** Decide the long flag, short alias (if any), whether it takes a value, its default, and how it combines with existing flags. Write the behavior in one sentence before coding.
2. **Parse it.** Extend `CliOptions` and `parseArgs` in `src/args.ts`. Support `--flag value`, `--flag=value`, and the short alias. Reject a missing value and unknown flags with a clear `Error`.
3. **Document the flag.** Update `HELP_TEXT` in `src/args.ts` and the options table in `README.md`.
4. **Use it.** Consume the option in `src/cli.ts`. Keep `run()` injectable, and preserve the non-TTY fallback.
5. **Expose it only if public.** Add new runtime exports to `src/index.ts` and update `tests/exports.test.ts`. Types that are only internal stay unexported.
6. **Test it.** Extend `tests/args.test.ts` for parsing and errors, `tests/cli.test.ts` for the flow, and `tests/exports.test.ts` if the surface changed.
7. **Run the gate.** `bun run gate`.

## Guardrails

- Do not add an argument-parsing dependency for one flag unless the existing parser cannot express it cleanly.
- Do not prompt in tests or in non-interactive runs.
- Do not break `--help`, `--name`, or the default no-argument path.
- Verify both `node bin/index.mjs --help` and `bun bin/index.mjs --help` after a build.
