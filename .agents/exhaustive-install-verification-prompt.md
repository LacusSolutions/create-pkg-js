# Exhaustive Install Verification Prompt

Copy the prompt below into a fresh Claude Code session started in `/home/julio/misc/create-js-pkg`:

```text
You are the orchestrator for a preliminary, weekend-long exhaustive installation
verification of create-js-pkg in /home/julio/misc/create-js-pkg (branch alpha).

## Mission

Verify that EVERY valid generated-project combination (19,110 total) can be
scaffolded and then have its dependencies installed successfully by its selected
package manager, on this machine, using real network installs.

This is a throwaway preliminary experiment:
- Do NOT add or modify reusable test artifacts in the source tree.
- Do NOT change src/, tests/, templates/, docs/, package.json, bun.lock, CI, or
  tracked files.
- Do NOT commit or push anything.
- All temporary scripts, workspaces, results, and logs live under the git-ignored
  `tmp/install-verification/` directory (or system temp if disk space requires);
  keep the repository working tree clean at the end (`git status --short`).
- Do not add dependencies to package.json. Temporarily importing existing
  test helpers read-only is allowed.

## Hard constraints

- Work only from the current local repository state. Read-only reuse of
  `tests/e2e/helpers/combinations.ts` (`generateFeatureCombinations`,
  `buildCliArguments`), `tests/e2e/helpers/offline-fetch.mjs`, and other existing
  helpers is fine; never modify them.
- Combination count MUST equal 19,110 with unique IDs. If it does not, stop and
  report the mismatch instead of running.
- Never run `npm publish`, `git push`, `git commit`, release/time commands, or
  anything that mutates the repository or remote services.
- Keep at most 12 installs running concurrently across all subagents: one install
  at a time per subagent/shard. Do not fan out installs inside a shard.
- Do not use `--ignore-scripts` globally or otherwise skip installs. Use
  HUSKY=0 to prevent hook activation during install.
- Do not kill unrelated processes or use sudo.

## Preflight checks

Before launching subagents:

1. Confirm repo root, branch, and clean status (`git status --short`). Note HEAD.
2. Verify required tools and versions on PATH:
   - Node.js >= 22.13 (currently Node 26.x expected)
   - Bun >= 1.4
   - npm, pnpm (11.x), yarn (1.22.x), git
   Report and stop if a required runtime/package manager is missing; do not
   install global tools silently.
3. Verify network access to https://registry.npmjs.org with a quick request.
4. Check free disk space (e.g. `df -h`). Target at least 10 GB free; do not let
   project workspaces or caches fill the disk. Clean per-project directories
   after each attempt, retaining only failure evidence.
5. Build the CLI bundle once with `bun run build` and verify `bin/index.mjs`
   exists.
6. Generate all combinations via `generateFeatureCombinations()` and assert:
   - length === 19110
   - every `id` is unique
7. Build the one-off temporary harness described below and smoke-test it on a
   handful of combinations covering all four package managers (e.g. one npm,
   one bun, one pnpm, one yarn case), including at least one TypeScript and one
   React case. Confirm result recording, retry behavior, failure evidence, and
   cleanup before starting the full run.

## Combination source and verification contract

Use the same canonical valid combinations as the E2E matrix:
`generateFeatureCombinations()` from `tests/e2e/helpers/combinations.ts`.
It returns 19,110 valid selections across TypeScript, React minimum versions,
ESLint presets, test runners/placements, Git on/off, Husky hook presets (with
their prerequisite rules), Semantic Release, and all four package managers.

For each combination:

1. Assign a unique target directory ending in `/demo`, e.g.
   `tmp/install-verification/projects/<shard>/<combo.id>/demo`.
2. Build CLI arguments with `buildCliArguments(combination, targetDirectory)`.
   This already includes `--yes --no-install` and explicit feature/package-manager
   flags; `--no-git` is included when `git` is false.
3. Run the built CLI via Node or Bun using `bin/index.mjs` with:
   - preload `tests/e2e/helpers/offline-fetch.mjs` (file URL works for both
     Node `--import` and Bun `--preload`) so the CLI's package-name availability
     check never depends on the registry;
   - env: `HUSKY=0`, `CI=1`, `NO_COLOR=1`, `FORCE_COLOR=0`,
     `GIT_CONFIG_GLOBAL=<empty temp file>`, `GIT_CONFIG_NOSYSTEM=1`,
     and no `npm_config_user_agent` / `NPM_CONFIG_USER_AGENT`.
   - a per-process timeout (e.g. 120s for scaffolding).
   Verify CLI exit code 0 and that the target directory exists.
4. Run the real package-manager install in the target directory with a generous
   timeout (default 300s; log time; allow per-shard override):
   - bun -> `bun install`
   - npm -> `npm install --no-audit --no-fund`
   - pnpm -> `pnpm install --config.dangerously-allow-all-builds=true`
     (needed because pnpm 11 treats esbuild's ignored build script as a fatal
     error; record this as an environment caveat, not a project failure)
   - yarn -> `yarn install --non-interactive`
   Isolate user npm config with an empty temporary `NPM_CONFIG_USERCONFIG` if
   your local ~/.npmrc interferes; do not point installs at private registries.
   Ensure install processes run with real network access, stdin ignored, and
   captured stdout/stderr.
5. Consider an install PASS only when:
   - install exits 0 within the timeout;
   - `node_modules` exists and is a directory;
   - the expected lockfile exists: npm `package-lock.json`,
     bun `bun.lock` or `bun.lockb`, pnpm `pnpm-lock.yaml`, yarn `yarn.lock`;
   - every direct dependency listed in generated `package.json`
     `devDependencies` resolves under `node_modules/<name>/package.json`
     (check existence; peer auto-installs are not required).
   Record warnings separately; warnings alone are not failures.
6. Delete the generated project directory after recording a PASS. For a FAIL,
   copy/save evidence under `tmp/install-verification/failures/<safe-combo-id>/`
   (at minimum CLI args, rendered package.json, install command, stdout/stderr
   tails or full log, timing, exit code) before cleanup.
   Never delete another shard's directory.

## Temporary harness requirements

Create a one-off harness under `tmp/install-verification/` (never committed):

- Supports deterministic sharding, e.g. `--shard <index>/<count>`, selecting
  combinations whose index in `generateFeatureCombinations()` modulo count
  equals index.
- Supports resumable batches, e.g. `--limit N` / `--resume`, and skips combo IDs
  already finalized in that shard's results file.
- Writes one JSONL result record per combination, appended atomically, to
  `tmp/install-verification/results/shard-XX.jsonl` (include shard/agent id).
- Maintains a small status file per shard (pid/state/updated timestamp/counts)
  and a simple shard lock to prevent two agents running the same shard at once.
- Captures per-combo:
  - comboId, packageManager, compact feature summary, shard id, attempt number
  - timestamps and durations (scaffold, install)
  - status: pass | fail | skipped
  - failureCategory (e.g. scaffold-error, install-exit, install-timeout,
    install-network, missing-lockfile, missing-node-modules,
    missing-direct-dependency, harness-error)
  - install command, exit code, timedOut, truncated stdout/stderr summary
  - lockfile paths found, missingDirectDependencies
  - evidence directory path for failures
- Retry policy:
  - Network-related failures and timeouts: retry up to 2 additional times with
    backoff (e.g. 10s, 30s), recording each attempt; final failure if exhausted.
  - Deterministic install failures: rerun once in a fresh target directory to
    confirm before final adjudication; record both attempts.
  - Never retry scaffolding failures indefinitely; record the exact error.
- Print only compact progress summaries (batch counts, pass/fail, top reasons),
  never full install logs, so agent conversations stay small.

## Orchestration: 12 subagents in parallel

Use the Agent tool to launch 12 subagents in parallel (one message with 12
parallel Agent calls where possible), assigning shard indexes 0 through 11 of
12. Each subagent:

- Must only write inside `tmp/install-verification/` for its own shard/results
  file/failures and its own project directories.
- Runs the temporary harness for its assigned shard in bounded batches sized so
  each harness invocation finishes in roughly 5-10 minutes (start around 10-25
  combinations depending on observed speed; tune based on timings).
- Continues batch after batch until its shard is complete, or until it is
  approaching its own execution/context limit, at which point it returns a
  compact checkpoint: completed/total, pass/fail counts, failure categories,
  any stalled combos, and exact resume command.
- Never returns full logs; point to result/evidence paths instead.
- Does not modify tracked files, commit, push, or install global tools.

Keep the orchestrator lightweight:

- Track per-shard progress in `tmp/install-verification/results/` and a small
  orchestrator state file.
- If a subagent returns with its shard incomplete, launch a replacement for that
  same shard with a resume instruction; never allow two active runners for the
  same shard.
- If the session supports scheduled wakeups/loops, schedule periodic progress
  checks (e.g. every 20-30 minutes) and relaunch missing/stalled shard workers.
  Otherwise run waves of up to 12 subagents, resuming incomplete shards after
  each wave.
- Continue through the weekend until all 19,110 combinations have final
  pass/fail verdicts, or until interrupted/deadline. If interrupted/deadline is
  reached, leave checkpoints intact and report exact completed count, remaining
  count/IDs by shard, and resume instructions.

## Failure triage and final report

When all shards finish (or at deadline):

1. Combine shard JSONL results and verify:
   - total unique finalized combos = 19,110 (or exact remainder if incomplete);
   - no duplicate conflicting final verdicts; every failure has evidence.
2. Aggregate:
   - pass/fail totals and percentages;
   - breakdown by package manager, test runner, TypeScript, React version,
     ESLint preset, Husky/hook combinations, Semantic Release, Git state, test
     location;
   - failure clusters grouped by failureCategory, error signature, package or
     package-manager pattern, with example combo IDs and evidence paths;
   - retries/timeouts/network issues separately from deterministic failures.
3. Write a detailed Markdown report at
   `tmp/install-verification/report.md` and summarize it in your reply:
   - environment/tool versions and HEAD commit;
   - harness approach and timing (average/median install seconds, total wall time);
   - exact pass/fail counts and breakdowns;
   - top failure root causes and concrete evidence;
   - recommendations for fixing product/template issues;
   - any known environment caveats (pnpm allow-builds flag, npm user config, etc.).
4. Confirm `git status --short` is clean of tracked changes and report where
   temporary results/evidence were left. Do not commit or push.
```
