# CLI standards

## Argument parsing

- Support long and short forms (`--name` / `-n`) and the `--name=value` form.
- Reject unknown options and missing values with a clear `Error` message.
- Keep `HELP_TEXT` in sync with the parser and the README options table.
- Parsing stays pure: no prompts, no I/O, no process access.

## Interaction

- `run()` accepts `argv`, `CliIO`, and optional adapters; defaults come from `process` only at the boundary.
- When stdin or stdout is not a TTY, prompts are unavailable: require `--yes` or explicit flags and fail with a clear message otherwise.
- Print through the injected `print` function so tests can capture output.
- Errors from the executable entry point are prefixed `create-js-pkg:` and set a non-zero exit code.

## Scaffolding

- Resolve every value before touching the filesystem; keep planning pure and apply effects through the injected `FileSystem` and `CommandRunner`.
- `--dry-run` must not write files or spawn processes.
- Treat package names and template paths as untrusted: validate them before commands or filesystem operations.
- Keep template placeholders limited to `{{key}}` and `{{json:key}}`; unknown placeholders must throw.

## Output

- Use `picocolors` for emphasis, not for essential meaning. The CLI must be readable without color.
- Keep option documentation in a table in the README.
- Show the detected runtime and package manager with their real versions and the matching invocation command.
- Do not add interactive steps that cannot be skipped in automation.

## Compatibility

- Verify the built CLI with both `node bin/index.mjs --help` and `bun bin/index.mjs --help`.
- Do not rely on Bun-only globals in `src/`; guard them through `process.versions` or injectable inputs.
- Keep the shebang in the Rollup banner and the executable bit on `bin/index.mjs`.
