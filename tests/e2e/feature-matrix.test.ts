import { describe, expect, it } from 'bun:test';

import { type SupportedPackageManager } from '../../src/package-manager';
import { generateFeatureCombinations } from './helpers/combinations';
import { parseMatrixSelection, selectMatrixCombinations } from './helpers/matrix-selection';
import { runShardedWorkers, type ShardedRunResult } from './helpers/worker-pool';

const WORKER_URL = new URL('./helpers/matrix-worker.ts', import.meta.url);
const MATRIX_TIMEOUT_MS = 180_000;
const EXPECTED_COMBINATION_COUNT = 19_110;
const SELECTION = parseMatrixSelection();
const SELECTED_COMBINATIONS = selectMatrixCombinations(generateFeatureCombinations(), SELECTION);

async function runPackageManagerMatrix(
  packageManager: SupportedPackageManager,
): Promise<ShardedRunResult> {
  return runShardedWorkers({
    baseData: { packageManager, selection: SELECTION },
    maxWorkers: SELECTION.maxWorkers,
    workerUrl: WORKER_URL,
  });
}

describe('feature matrix', () => {
  describe('when enumerating valid feature combinations', () => {
    it('covers every valid combination exactly once', () => {
      const combinations = generateFeatureCombinations();
      const ids = combinations.map((combination) => combination.id);

      expect(combinations).toHaveLength(EXPECTED_COMBINATION_COUNT);
      expect(new Set(ids).size).toBe(combinations.length);

      combinations.forEach((combination) => {
        const { features } = combination;

        if (features.testRunner === 'bun-test') {
          expect(combination.packageManager).toBe('bun');
        }

        if (features.react) {
          expect(features.eslintPreset === 'react' || !features.eslint).toBe(true);
        }

        if (!combination.git) {
          expect(features.husky).toBe(false);
          expect(features.commitlint).toBe(false);
          expect(features.lintStaged).toBe(false);
          expect(features.huskyQuality).toBe(false);
          expect(features.semanticRelease).toBe(false);
        }

        if (features.lintStaged) {
          expect(features.husky).toBe(true);
          expect(features.eslint).toBe(true);
        }

        if (!features.husky) {
          expect(features.commitlint).toBe(false);
          expect(features.lintStaged).toBe(false);
          expect(features.huskyQuality).toBe(false);
        }

        if (features.semanticRelease) {
          expect(combination.git).toBe(true);
        }
      });
    });
  });

  SELECTION.packageManagers.forEach((packageManager) => {
    describe(`when the package manager is ${packageManager}`, () => {
      it(
        'scaffolds every valid combination identically through CLI flags and interactive prompts',
        async () => {
          const expected = SELECTED_COMBINATIONS.filter(
            (combination) => combination.packageManager === packageManager,
          ).length;
          const { failures, tested } = await runPackageManagerMatrix(packageManager);

          expect(tested).toBe(expected);
          expect(failures.map((failure) => `${failure.id}: ${failure.message}`)).toEqual([]);
        },
        MATRIX_TIMEOUT_MS,
      );
    });
  });
});
