import { type CommandRunner } from '../lib/commands';

/**
 * Git identity the application can use for defaults.
 */
export interface GitIdentity {
  /**
   * Configured email address, or an empty string.
   */
  email: string;
  /**
   * Configured user name, or an empty string.
   */
  name: string;
}

/**
 * Reads one global Git configuration value.
 *
 * A missing key, an unset value, or a missing Git installation is reported as
 * an empty string so the caller can fall back to its own default.
 *
 * @param commands Process runner used for the lookup.
 * @param key Configuration key, e.g. `user.name`.
 * @returns The trimmed value, or an empty string.
 */
async function readConfig(commands: CommandRunner, key: string): Promise<string> {
  try {
    return (await commands.capture('git', ['config', '--global', '--get', key])).trim();
  } catch {
    return '';
  }
}

/**
 * Reads the global Git user name and email.
 *
 * @param commands Process runner used for the lookups.
 * @returns The configured identity; each field is empty when unavailable.
 */
export async function readGitIdentity(commands: CommandRunner): Promise<GitIdentity> {
  const [name, email] = await Promise.all([
    readConfig(commands, 'user.name'),
    readConfig(commands, 'user.email'),
  ]);

  return { email, name };
}
