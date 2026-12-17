import { parentPort, workerData } from 'node:worker_threads';

import { type SupportedPackageManager } from '../../../src/package-manager';
import { generateFeatureCombinations } from './combinations';
import { loadTemplateSeed } from './matrix-filesystem';
import { errorMessage, validateCombination } from './matrix-validation';

export interface MatrixWorkerData {
  packageManager: SupportedPackageManager;
  shardCount: number;
  shardIndex: number;
}

export interface MatrixFailure {
  id: string;
  message: string;
}

export interface MatrixWorkerResult {
  failures: MatrixFailure[];
  tested: number;
}

async function runWorker({
  packageManager,
  shardCount,
  shardIndex,
}: MatrixWorkerData): Promise<void> {
  const seed = await loadTemplateSeed();
  const combinations = generateFeatureCombinations()
    .filter((combination) => combination.packageManager === packageManager)
    .filter((_, index) => index % shardCount === shardIndex);
  const failures: MatrixFailure[] = [];

  for (const combination of combinations) {
    try {
      await validateCombination(combination, seed);
    } catch (error) {
      failures.push({ id: combination.id, message: errorMessage(error) });
    }
  }

  const result: MatrixWorkerResult = { failures, tested: combinations.length };

  parentPort?.postMessage(result);
}

if (parentPort) {
  const data = workerData as MatrixWorkerData;

  runWorker(data).catch((error: unknown) => {
    parentPort?.postMessage({ error: errorMessage(error) });
  });
}
