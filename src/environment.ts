import { type Agent, type AgentName, detect } from 'package-manager-detector';
import { normalizeAgentVersion, resolveAgent } from 'package-manager-detector/detect';

export type RuntimeName = 'bun' | 'node';

export interface RuntimeVersions {
  bun?: string;
  node: string;
}

export interface RuntimeInfo {
  name: RuntimeName;
  version: string;
}

export interface PackageManagerInfo {
  agent: Agent | null;
  invoker: string;
}

export interface DetectPackageManagerOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  userAgent?: string;
}

const DEFAULT_INVOKER = 'npx create-js-pkg';

const INVOKERS: Partial<Record<Agent, string>> = {
  'bun': 'bunx create-js-pkg',
  'deno': 'deno run -A npm:create-js-pkg',
  'npm': DEFAULT_INVOKER,
  'pnpm': 'pnpm dlx create-js-pkg',
  'pnpm@6': 'pnpx create-js-pkg',
  'pnpm-rush': 'pnpm dlx create-js-pkg',
  'yarn': 'yarn dlx create-js-pkg',
  'yarn@berry': 'yarn dlx create-js-pkg',
};

/**
 * Detects whether the process is running on Bun or Node.js.
 *
 * Bun exposes its own version through `process.versions.bun`; when the property
 * is present, Bun is the runtime even if `versions.node` exists too (Bun
 * reports the Node.js version it is compatible with).
 *
 * @param versions Runtime versions, injectable for testing.
 * @returns Runtime name and version.
 */
export function detectRuntime(
  versions: RuntimeVersions = process.versions as RuntimeVersions,
): RuntimeInfo {
  if (versions.bun) {
    return { name: 'bun', version: versions.bun };
  }

  return { name: 'node', version: versions.node };
}

/**
 * Resolves the package manager that launched the CLI from the
 * `npm_config_user_agent` header, e.g. `bun/1.4.5 npm/? node/v24.13.1`.
 *
 * @param userAgent The user agent header, if any.
 * @returns The detected agent, or `null` when unknown/absent.
 */
export function agentFromUserAgent(userAgent: string | undefined): Agent | null {
  const header = userAgent?.trim().split(/\s+/)[0];

  if (!header) {
    return null;
  }

  const [name, version] = header.split('/');

  if (!name) {
    return null;
  }

  try {
    return resolveAgent(name as AgentName, normalizeAgentVersion(version))?.agent ?? null;
  } catch {
    return null;
  }
}

/**
 * Tells whether the CLI is running on Node.js but was launched by Bun.
 *
 * `bunx` honors the Node.js shebang and spawns Node.js when it is installed, so
 * the entry point re-executes itself with Bun in that case. When Node.js is
 * absent, `bunx` already falls back to Bun and no relaunch is needed.
 *
 * @param versions Runtime versions, injectable for testing.
 * @param userAgent The `npm_config_user_agent` header, if any.
 * @returns Whether the process should be relaunched with Bun.
 */
export function shouldRelaunchWithBun(
  versions: RuntimeVersions,
  userAgent: string | undefined,
): boolean {
  return !versions.bun && agentFromUserAgent(userAgent) === 'bun';
}

/**
 * Maps a package manager agent to the command that runs this CLI with it.
 *
 * @param agent The detected package manager agent.
 * @returns A ready-to-run command line.
 */
export function invokerFor(agent: Agent | null): string {
  if (!agent) {
    return DEFAULT_INVOKER;
  }

  return INVOKERS[agent] ?? `${agent} create-js-pkg`;
}

/**
 * Detects the package manager that invoked the CLI, falling back to the
 * lockfile of the current directory when the user agent is unavailable.
 *
 * @param options Detection options, injectable for testing.
 * @returns The detected agent and the command that invokes this CLI.
 */
export async function detectPackageManager(
  options: DetectPackageManagerOptions = {},
): Promise<PackageManagerInfo> {
  const { cwd = process.cwd(), env = process.env } = options;
  const userAgent = options.userAgent ?? env.npm_config_user_agent;
  const agent = agentFromUserAgent(userAgent) ?? (await detect({ cwd }))?.agent ?? null;

  return { agent, invoker: invokerFor(agent) };
}
