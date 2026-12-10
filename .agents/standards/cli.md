# CLI standards

## Argument parsing

- Support long and short forms (`--name` / `-n`) and the `--name=value` form.
- Reject unknown options and missing values with a clear `Error` message.
- Keep `HELP_TEXT` in sync with the parser and the README options table.
- Parsing stays pure: no prompts, no I/O, no process access.

## Interaction

- `run()` accepts `argv` and `CliIO`; defaults come from `process` only at the boundary.
- When stdin or stdout is not a TTY, skip prompts and use the documented fallback.
- Print through the injected `print` function so tests can capture output.
- Errors from the executable entry point are prefixed `create-js-pkg:` and set a non-zero exit code.

## Output

- Use `picocolors` for emphasis, not for essential meaning. The CLI must be readable without color.
- Keep option documentation in a table in the README.
- Show the detected runtime and package manager with their real versions and the matching invocation command.
- Do not add interactive steps that cannot be skipped in automation.

## Compatibility

- Verify the built CLI with both `node bin/index.mjs --help` and `bun bin/index.mjs --help`.
- Do not rely on Bun-only globals in `src/`; guard them through `process.versions` or injectable inputs.
- Keep the shebang in the Rollup banner and the executable bit on `bin/index.mjs`.
