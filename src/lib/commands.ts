import { execa } from 'execa';

export interface CommandRunOptions {
  cwd?: string;
}

/**
 * Process spawning the application needs, injectable for testing.
 */
export interface CommandRunner {
  /**
   * Runs a command to completion.
   *
   * @param command Executable to run.
   * @param args Arguments passed as an array, never through a shell.
   * @param options Working directory for the command.
   * @throws {Error} When the command cannot start or exits unsuccessfully.
   */
  run: (command: string, args: readonly string[], options?: CommandRunOptions) => Promise<void>;
}

/**
 * Builds the command runner used by the executable.
 *
 * @returns A runner backed by execa that inherits terminal input and output.
 */
export function createCommandRunner(): CommandRunner {
  return {
    run: async (command, args, options = {}): Promise<void> => {
      await execa(command, [...args], { cwd: options.cwd, stdio: 'inherit' });
    },
  };
}
