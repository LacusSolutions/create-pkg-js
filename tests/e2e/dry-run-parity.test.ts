import { describe, expect, it } from 'bun:test';

import { generateFeaturePresenceCombinations } from './helpers/combinations';
import { parseMatrixSelection, selectMatrixCombinations } from './helpers/matrix-selection';
import { runShardedWorkers } from './helpers/worker-pool';

const WORKER_URL = new URL('./helpers/dry-run-worker.ts', import.meta.url);
const DRY_RUN_TIMEOUT_MS = 120_000;
const EXPECTED_PRESENCE_COMBINATION_COUNT = 1_560;
const SELECTION = parseMatrixSelection();
const SELECTED_COMBINATIONS = selectMatrixCombinations(
  generateFeaturePresenceCombinations(),
  SELECTION,
);

describe('dry-run parity', () => {
  describe('when enumerating the feature-presence matrix', () => {
    it('collapses only the default option variants', () => {
      const combinations = generateFeaturePresenceCombinations();
      const ids = combinations.map((combination) => combination.id);

      expect(combinations).toHaveLength(EXPECTED_PRESENCE_COMBINATION_COUNT);
      expect(new Set(ids).size).toBe(combinations.length);

      combinations.forEach(({ features }) => {
        if (features.react) {
          expect(features.reactMinVersion).toBe('19');
        }

        if (features.eslint) {
          expect(features.eslintPreset).toBe(features.react ? 'react' : 'node');
        }

        expect(features.testLocation).toBe('tests');
      });
    });
  });

  describe('when running the feature-presence matrix with dry-run', () => {
    it(
      'prints the same files and commands as apply without writing or spawning',
      async () => {
        const { failures, tested } = await runShardedWorkers({
          baseData: { selection: SELECTION },
          maxWorkers: SELECTION.maxWorkers,
          workerUrl: WORKER_URL,
        });

        expect(tested).toBe(SELECTED_COMBINATIONS.length);
        expect(failures.map((failure) => `${failure.id}: ${failure.message}`)).toEqual([]);
      },
      DRY_RUN_TIMEOUT_MS,
    );
  });
});
