import { describe, expect, it } from 'bun:test';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

import {
  SUPPORTED_PACKAGE_MANAGERS,
  type SupportedPackageManager,
} from '../../src/package-manager';
import { generateFeatureCombinations } from './helpers/combinations';
import {
  type MatrixFailure,
  type MatrixWorkerData,
  type MatrixWorkerResult,
} from './helpers/matrix-worker';

const WORKER_PATH = fileURLToPath(new URL('./helpers/matrix-worker.ts', import.meta.url));
const MAX_WORKERS = 8;
const MATRIX_TIMEOUT_MS = 180_000;
const EXPECTED_COMBINATION_COUNT = 19_110;

interface WorkerMessage {
  error?: string;
  failures?: MatrixFailure[];
  tested?: number;
}

function workerShardCount(): number {
  return Math.max(1, Math.min(availableParallelism(), MAX_WORKERS));
}

function runMatrixWorker(data: MatrixWorkerData): Promise<MatrixWorkerResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(WORKER_PATH, { workerData: data });
    let settled = false;

    worker.once('message', (message: WorkerMessage) => {
      settled = true;

      if (message.error) {
        reject(new Error(message.error));

        return;
      }

      resolve({
        failures: message.failures ?? [],
        tested: message.tested ?? 0,
      });
    });
    worker.once('error', (error) => {
      if (!settled) {
        settled = true;
        reject(error);
      }
    });
    worker.once('exit', (code) => {
      if (!settled) {
        settled = true;
        reject(new Error(`Matrix worker exited with code ${code} before reporting`));
      }
    });
  });
}

async function runPackageManagerMatrix(packageManager: SupportedPackageManager): Promise<{
  failures: MatrixFailure[];
  tested: number;
}> {
  const shardCount = workerShardCount();
  const results = await Promise.all(
    Array.from({ length: shardCount }, (_, shardIndex) =>
      runMatrixWorker({ packageManager, shardCount, shardIndex }),
    ),
  );

  return {
    failures: results.flatMap((result) => result.failures),
    tested: results.reduce((total, result) => total + result.tested, 0),
  };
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

  SUPPORTED_PACKAGE_MANAGERS.forEach((packageManager) => {
    describe(`when the package manager is ${packageManager}`, () => {
      it(
        'scaffolds every valid combination identically through CLI flags and interactive prompts',
        async () => {
          const { failures, tested } = await runPackageManagerMatrix(packageManager);

          expect(tested).toBeGreaterThan(0);
          expect(failures.map((failure) => `${failure.id}: ${failure.message}`)).toEqual([]);
        },
        MATRIX_TIMEOUT_MS,
      );
    });
  });
});
