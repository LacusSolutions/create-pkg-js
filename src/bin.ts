import { execaSync } from 'execa';
import { fileURLToPath } from 'node:url';

import { run } from './cli';
import { shouldRelaunchWithBun } from './environment';
import { createConsolaLogger } from './lib/logger';

/**
 * Re-executes the CLI with Bun, preserving arguments and terminal I/O.
 *
 * @returns The child exit code, or `null` when Bun could not be spawned.
 */
function relaunchWithBun(): null | number {
  try {
    execaSync('bun', [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
      stdio: 'inherit',
    });

    return 0;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }

    return (error as { exitCode?: number }).exitCode ?? 1;
  }
}

const relaunchExitCode = shouldRelaunchWithBun(process.versions, process.env.npm_config_user_agent)
  ? relaunchWithBun()
  : null;

if (relaunchExitCode === null) {
  run().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);

    createConsolaLogger().error(`create-js-pkg: ${message}`);
    process.exitCode = 1;
  });
} else {
  process.exitCode = relaunchExitCode;
}
