# Deterministic gates

Gates are the checks an agent (or a human, or CI) must pass before a change is considered done. They are deterministic: same repository state, same command, same result.

## Run everything

```bash
bun run gate
```

`bun run gate` runs the gates in the order below and stops at the first failure. To run a subset, pass gate IDs. Requesting `smoke` or `package` also runs `build` first.

```bash
bun run gate lint test
```

To list the available gates:

```bash
bun .agents/gates/run.mjs --list
```

## Gate catalog

| ID           | Proves                                                                                                                              | Command                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `harness`    | `AGENTS.md` links resolve, required harness files exist, no tool-specific agent paths, skills have valid frontmatter                | `bun .agents/gates/harness-check.mjs`                   |
| `type-check` | TypeScript compiles in strict mode without emitting                                                                                 | `bun run type-check`                                    |
| `lint`       | ESLint and Prettier report no errors                                                                                                | `bun run lint`                                          |
| `test`       | The Bun suite passes                                                                                                                | `bun run test:ci`                                       |
| `build`      | Rollup produces `bin/index.mjs`                                                                                                     | `bun run build`                                         |
| `smoke`      | The built CLI starts and prints help on Node.js and Bun                                                                             | `node bin/index.mjs --help`, `bun bin/index.mjs --help` |
| `package`    | The npm tarball contains `bin/index.mjs` and `templates/vanilla-js/template.json`, and excludes source, tests, docs, and `.agents/` | `npm pack --dry-run --json --ignore-scripts`            |

`build` runs before `smoke` and `package`. Do not reorder those three.

## Failure policy

- Fix the cause. Never bypass a gate with `--no-verify`, `eslint-disable` without a narrow reason, or a skipped test.
- If a gate is wrong, change the gate in the same pull request and explain why.
- CI mirrors these checks in `.github/workflows/ci.yml`. A change that passes locally but not in CI is not green.

## Adding a gate

1. Add the step to `run.mjs` in the correct position.
2. Add a row to the catalog above.
3. Add the check to CI if it must block merges.
4. Run `bun run gate` and confirm the new gate fails when it should.
