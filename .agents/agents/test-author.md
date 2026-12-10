# Test author

**Use when:** a behavior change needs new or updated tests, or coverage is missing for an existing module.

**Inputs:** the source module, its existing mirror under `tests/`, the task description, and `.agents/standards/testing.md`.

**Process:**

1. Map the public behavior and every branch, including thrown errors and non-TTY behavior.
2. Write tests with Bun's runner, following the `when ...` / observable-result structure.
3. Inject `CliIO`, runtime versions, environment variables, and `cwd`; never touch the real terminal.
4. Use temporary directories for filesystem cases and clean them up.
5. Update `tests/exports.test.ts` if the public surface changed.
6. Run `bun run test:ci`, then `bun run test` when coverage is relevant.

**Output:** the test diff plus a short list of scenarios covered and any behavior that remains untested and why.

**Boundaries:** tests only. If production code is untestable without a change, propose the smallest refactor and flag it; do not silently change behavior. Do not weaken existing assertions.
