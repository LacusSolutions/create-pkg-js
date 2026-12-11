import { execa } from 'execa';

export interface CommandRunner {
  run: (command: string, args: readonly string[], options: { cwd: string }) => Promise<void>;
}

/**
 * Builds the command adapter used by the executable.
 *
 * @returns A runner backed by execa that inherits terminal input and output.
 */
export function createCommandRunner(): CommandRunner {
  return {
    run: async (command, args, { cwd }): Promise<void> => {
      await execa(command, [...args], { cwd, stdio: 'inherit' });
    },
  };
}
