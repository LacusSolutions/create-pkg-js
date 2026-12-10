import { spawn } from 'node:child_process';

export interface CommandRunner {
  run: (command: string, args: readonly string[], options: { cwd: string }) => Promise<void>;
}

/**
 * Builds the command adapter used by the executable.
 *
 * @returns A runner that inherits terminal input and output.
 */
export function createCommandRunner(): CommandRunner {
  return {
    run: (command, args, { cwd }) =>
      new Promise((resolve, reject) => {
        const child = spawn(command, [...args], { cwd, stdio: 'inherit' });

        child.once('error', reject);
        child.once('close', (code) => {
          if (code === 0) {
            resolve();

            return;
          }

          reject(
            new Error(`Command failed (exit ${code ?? 'unknown'}): ${command} ${args.join(' ')}`),
          );
        });
      }),
  };
}
