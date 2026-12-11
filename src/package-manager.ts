import { type RuntimeInfo } from './environment';
import { type PackageManagerAgent } from './lib/package-manager-detection';

export type SupportedPackageManager = 'bun' | 'npm' | 'pnpm' | 'yarn';

export const SUPPORTED_PACKAGE_MANAGERS = ['bun', 'npm', 'pnpm', 'yarn'] as const;

export interface ResolvePackageManagerOptions {
  detectedAgent: null | PackageManagerAgent;
  requested?: SupportedPackageManager;
  runtime: RuntimeInfo;
}

/**
 * Checks whether a string is one of the package managers the template supports.
 *
 * @param value Candidate package manager.
 * @returns Whether the value is supported.
 */
export function isSupportedPackageManager(value: string): value is SupportedPackageManager {
  return (SUPPORTED_PACKAGE_MANAGERS as readonly string[]).includes(value);
}

/**
 * Maps a detected package-manager agent to a supported manager.
 *
 * @param agent Detected agent, if any.
 * @returns The supported manager, or `null` when the agent is unsupported.
 */
export function normalizePackageManager(
  agent: null | PackageManagerAgent,
): null | SupportedPackageManager {
  switch (agent) {
    case 'bun':
      return 'bun';

    case 'npm':
      return 'npm';

    case 'pnpm':
    case 'pnpm-rush':
    case 'pnpm@6':
      return 'pnpm';

    case 'yarn':
    case 'yarn@berry':
      return 'yarn';

    default:
      return null;
  }
}

/**
 * Returns the package manager that matches the running runtime.
 *
 * @param runtime Detected runtime.
 * @returns `bun` on Bun and `npm` on Node.js.
 */
export function defaultPackageManager(runtime: RuntimeInfo): SupportedPackageManager {
  return runtime.name === 'bun' ? 'bun' : 'npm';
}

/**
 * Resolves the manager used to install the generated project.
 *
 * @param options Requested manager, detected agent, and runtime.
 * @returns The requested manager, else the detected one, else the runtime
 *   default.
 */
export function resolvePackageManager({
  detectedAgent,
  requested,
  runtime,
}: ResolvePackageManagerOptions): SupportedPackageManager {
  return requested ?? normalizePackageManager(detectedAgent) ?? defaultPackageManager(runtime);
}

/**
 * Returns the test command that works on the running runtime.
 *
 * @param runtime Detected runtime.
 * @returns `bun test` on Bun and `node --test` on Node.js.
 */
export function resolveTestCommand(runtime: RuntimeInfo): string {
  return runtime.name === 'bun' ? 'bun test' : 'node --test';
}
