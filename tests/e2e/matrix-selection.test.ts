import { describe, expect, it } from 'bun:test';

import {
  SUPPORTED_PACKAGE_MANAGERS,
  type SupportedPackageManager,
} from '../../src/package-manager';
import { parseMatrixSelection, selectMatrixCombinations } from './helpers/matrix-selection';

interface FakeCombination {
  id: string;
  packageManager: SupportedPackageManager;
}

const COMBINATIONS: FakeCombination[] = [
  { id: 'npm-1', packageManager: 'npm' },
  { id: 'bun-1', packageManager: 'bun' },
  { id: 'npm-2', packageManager: 'npm' },
  { id: 'pnpm-1', packageManager: 'pnpm' },
  { id: 'yarn-1', packageManager: 'yarn' },
  { id: 'npm-3', packageManager: 'npm' },
];

describe('matrix selection', () => {
  describe('when environment variables are absent', () => {
    it('selects every package manager and shard with the default worker cap', () => {
      expect(parseMatrixSelection({})).toEqual({
        maxWorkers: 8,
        packageManagers: [...SUPPORTED_PACKAGE_MANAGERS],
        shardCount: 1,
        shardIndex: 0,
      });
    });
  });

  describe('when filters, shards, and workers are configured', () => {
    it('parses the values and deduplicates package managers', () => {
      const selection = parseMatrixSelection({
        E2E_MATRIX_PACKAGE_MANAGER: 'pnpm, bun, pnpm',
        E2E_MATRIX_SHARD: '1/3',
        E2E_MATRIX_WORKERS: '4',
      });

      expect(selection).toEqual({
        maxWorkers: 4,
        packageManagers: ['pnpm', 'bun'],
        shardCount: 3,
        shardIndex: 1,
      });
    });
  });

  describe('when environment values are invalid', () => {
    it('rejects unknown or empty package managers', () => {
      expect(() => parseMatrixSelection({ E2E_MATRIX_PACKAGE_MANAGER: 'deno' })).toThrow(
        'Unsupported package manager in E2E_MATRIX_PACKAGE_MANAGER: "deno"',
      );
      expect(() => parseMatrixSelection({ E2E_MATRIX_PACKAGE_MANAGER: ' , ' })).toThrow(
        'E2E_MATRIX_PACKAGE_MANAGER must list at least one package manager',
      );
    });

    it('rejects malformed or out-of-range shards', () => {
      expect(() => parseMatrixSelection({ E2E_MATRIX_SHARD: '0' })).toThrow(
        'Invalid E2E_MATRIX_SHARD "0": expected "<index>/<count>"',
      );
      expect(() => parseMatrixSelection({ E2E_MATRIX_SHARD: '1/2/3' })).toThrow(
        'Invalid E2E_MATRIX_SHARD "1/2/3"',
      );
      expect(() => parseMatrixSelection({ E2E_MATRIX_SHARD: '2/2' })).toThrow(
        'Invalid E2E_MATRIX_SHARD "2/2": expected 0 <= index < count',
      );
      expect(() => parseMatrixSelection({ E2E_MATRIX_SHARD: '0/0' })).toThrow(
        'Invalid E2E_MATRIX_SHARD "0/0": expected 0 <= index < count',
      );
    });

    it('rejects invalid worker counts', () => {
      expect(() => parseMatrixSelection({ E2E_MATRIX_WORKERS: '0' })).toThrow(
        'Invalid E2E_MATRIX_WORKERS "0": expected a positive integer',
      );
      expect(() => parseMatrixSelection({ E2E_MATRIX_WORKERS: 'two' })).toThrow(
        'Invalid E2E_MATRIX_WORKERS "two": expected a positive integer',
      );
    });
  });

  describe('when selecting combinations', () => {
    it('filters by package manager and applies the shard in order', () => {
      const selected = selectMatrixCombinations(COMBINATIONS, {
        packageManagers: ['npm', 'pnpm'],
        shardCount: 2,
        shardIndex: 1,
      });

      expect(selected.map(({ id }) => id)).toEqual(['npm-2', 'npm-3']);
    });

    it('returns every filtered combination without sharding', () => {
      const selected = selectMatrixCombinations(COMBINATIONS, {
        packageManagers: ['bun'],
        shardCount: 1,
        shardIndex: 0,
      });

      expect(selected.map(({ id }) => id)).toEqual(['bun-1']);
    });
  });
});
