import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pc from 'picocolors';

import { run } from './cli';
import { shouldRelaunchWithBun } from './environment';

/**
 * Re-executes the CLI with Bun, preserving arguments and terminal I/O.
 *
 * @returns The child exit code, or `null` when Bun could not be spawned.
 */
function relaunchWithBun(): null | number {
  const result = spawnSync('bun', [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: 'inherit',
  });

  return result.error ? null : (result.status ?? 1);
}

const relaunchExitCode = shouldRelaunchWithBun(process.versions, process.env.npm_config_user_agent)
  ? relaunchWithBun()
  : null;

if (relaunchExitCode === null) {
  run().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);

    console.error(pc.red(`create-js-pkg: ${message}`));
    process.exitCode = 1;
  });
} else {
  process.exitCode = relaunchExitCode;
}
