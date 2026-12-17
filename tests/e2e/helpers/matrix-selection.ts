import {
  SUPPORTED_PACKAGE_MANAGERS,
  type SupportedPackageManager,
} from '../../../src/package-manager';

export interface MatrixExecutionSelection {
  packageManagers: readonly SupportedPackageManager[];
  shardCount: number;
  shardIndex: number;
}

export interface MatrixSelection extends MatrixExecutionSelection {
  maxWorkers: number;
}

const DEFAULT_MAX_WORKERS = 8;
const PACKAGE_MANAGER_VALUES = new Set<string>(SUPPORTED_PACKAGE_MANAGERS);

function parsePackageManagers(raw: string | undefined): SupportedPackageManager[] {
  if (raw === undefined) {
    return [...SUPPORTED_PACKAGE_MANAGERS];
  }

  const tokens = raw
    .split(',')
    .map((token) => token.trim())
    .filter((token) => token.length > 0);

  if (tokens.length === 0) {
    throw new Error('E2E_MATRIX_PACKAGE_MANAGER must list at least one package manager');
  }

  const packageManagers: SupportedPackageManager[] = [];

  tokens.forEach((token) => {
    if (!PACKAGE_MANAGER_VALUES.has(token)) {
      throw new Error(
        `Unsupported package manager in E2E_MATRIX_PACKAGE_MANAGER: "${token}". Expected one of: ${SUPPORTED_PACKAGE_MANAGERS.join(', ')}`,
      );
    }

    const packageManager = token as SupportedPackageManager;

    if (!packageManagers.includes(packageManager)) {
      packageManagers.push(packageManager);
    }
  });

  return packageManagers;
}

function parseShard(raw: string | undefined): { shardCount: number; shardIndex: number } {
  if (raw === undefined) {
    return { shardCount: 1, shardIndex: 0 };
  }

  const match = /^(\d+)\/(\d+)$/.exec(raw.trim());

  if (!match) {
    throw new Error(
      `Invalid E2E_MATRIX_SHARD "${raw}": expected "<index>/<count>" (for example 0/2)`,
    );
  }

  const shardIndex = Number(match[1]);
  const shardCount = Number(match[2]);

  if (shardCount < 1 || shardIndex < 0 || shardIndex >= shardCount) {
    throw new Error(
      `Invalid E2E_MATRIX_SHARD "${raw}": expected 0 <= index < count with count >= 1`,
    );
  }

  return { shardCount, shardIndex };
}

function parseMaxWorkers(raw: string | undefined): number {
  if (raw === undefined) {
    return DEFAULT_MAX_WORKERS;
  }

  const trimmed = raw.trim();

  if (!/^[1-9]\d*$/.test(trimmed)) {
    throw new Error(`Invalid E2E_MATRIX_WORKERS "${raw}": expected a positive integer`);
  }

  return Number(trimmed);
}

/**
 * Reads matrix filtering, sharding, and worker options from the environment.
 *
 * Supported variables:
 *
 * - `E2E_MATRIX_PACKAGE_MANAGER`: comma-separated package manager subset.
 * - `E2E_MATRIX_SHARD`: `index/count` shard selector applied after filtering.
 * - `E2E_MATRIX_WORKERS`: positive cap on local worker threads.
 *
 * @param env Environment variables to read.
 * @returns Normalized matrix execution selection.
 * @throws {Error} When a variable has an invalid value.
 */
export function parseMatrixSelection(env: NodeJS.ProcessEnv = process.env): MatrixSelection {
  const { shardCount, shardIndex } = parseShard(env.E2E_MATRIX_SHARD);

  return {
    maxWorkers: parseMaxWorkers(env.E2E_MATRIX_WORKERS),
    packageManagers: parsePackageManagers(env.E2E_MATRIX_PACKAGE_MANAGER),
    shardCount,
    shardIndex,
  };
}

/**
 * Filters matrix combinations by package manager and optional shard.
 *
 * @param combinations Ordered feature combinations.
 * @param selection Matrix filtering selection.
 * @returns Selected combinations in original order.
 */
export function selectMatrixCombinations<T extends { packageManager: SupportedPackageManager }>(
  combinations: readonly T[],
  selection: Pick<MatrixExecutionSelection, 'packageManagers' | 'shardCount' | 'shardIndex'>,
): T[] {
  const allowed = new Set<SupportedPackageManager>(selection.packageManagers);
  const filtered = combinations.filter((combination) => allowed.has(combination.packageManager));

  if (selection.shardCount === 1) {
    return filtered;
  }

  return filtered.filter((_, index) => index % selection.shardCount === selection.shardIndex);
}
