import { type Agent, type AgentName, detect } from 'package-manager-detector';
import { normalizeAgentVersion, resolveAgent } from 'package-manager-detector/detect';

/**
 * Package-manager agents the application knows how to handle.
 *
 * Mirrors the detector's vocabulary without exposing its types to consumers.
 */
export type PackageManagerAgent =
  | 'aube'
  | 'bun'
  | 'deno'
  | 'npm'
  | 'nub'
  | 'pnpm-rush'
  | 'pnpm'
  | 'pnpm@6'
  | 'upm'
  | 'yarn'
  | 'yarn@berry';

/**
 * Package-manager detection the application needs.
 */
export interface PackageManagerDetector {
  /**
   * Resolves the agent that launched the CLI from a user-agent header.
   *
   * @param userAgent The `npm_config_user_agent` value, if any.
   * @returns The detected agent, or `null` when unknown or absent.
   */
  agentFromUserAgent: (userAgent: string | undefined) => null | PackageManagerAgent;
  /**
   * Detects the agent from the project directory and its lockfiles.
   *
   * @param options Working directory to inspect.
   * @returns The detected agent, or `null` when none is found.
   */
  detectAgent: (options: { cwd: string }) => Promise<null | PackageManagerAgent>;
}

/**
 * Reads the package-manager header, e.g. `bun/1.4.5 npm/? node/v24.13.1`.
 *
 * @param userAgent The user agent header, if any.
 * @param resolve Resolves a name and version to an agent.
 * @returns The detected agent, or `null` when unknown or absent.
 */
function agentFromHeader(
  userAgent: string | undefined,
  resolve: (name: AgentName, version: string | undefined) => Agent | undefined,
): null | PackageManagerAgent {
  const header = userAgent?.trim().split(/\s+/)[0];

  if (!header) {
    return null;
  }

  const [name, version] = header.split('/');

  if (!name) {
    return null;
  }

  try {
    return resolve(name as AgentName, normalizeAgentVersion(version)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Builds the package-manager detector used by the executable.
 *
 * @returns Detection operations backed by `package-manager-detector`.
 */
export function createPackageManagerDetector(): PackageManagerDetector {
  return {
    agentFromUserAgent: (userAgent): null | PackageManagerAgent =>
      agentFromHeader(userAgent, (name, version) => resolveAgent(name, version)?.agent),
    detectAgent: async ({ cwd }): Promise<null | PackageManagerAgent> =>
      (await detect({ cwd }))?.agent ?? null,
  };
}
