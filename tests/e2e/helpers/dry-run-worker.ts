import { parentPort, workerData } from 'node:worker_threads';

import { generateFeaturePresenceCombinations } from './combinations';
import { validateDryRunParity } from './dry-run-validation';
import { loadTemplateSeed } from './matrix-filesystem';
import { type MatrixExecutionSelection, selectMatrixCombinations } from './matrix-selection';
import { errorMessage } from './matrix-validation';
import { type WorkerFailure } from './worker-pool';

interface DryRunWorkerData {
  selection: MatrixExecutionSelection;
  shardCount: number;
  shardIndex: number;
}

interface DryRunWorkerResult {
  failures: WorkerFailure[];
  tested: number;
}

async function runWorker({ selection, shardCount, shardIndex }: DryRunWorkerData): Promise<void> {
  const seed = await loadTemplateSeed();
  const combinations = selectMatrixCombinations(
    generateFeaturePresenceCombinations(),
    selection,
  ).filter((_, index) => index % shardCount === shardIndex);
  const failures: WorkerFailure[] = [];

  for (const combination of combinations) {
    try {
      await validateDryRunParity(combination, seed);
    } catch (error) {
      failures.push({ id: combination.id, message: errorMessage(error) });
    }
  }

  const result: DryRunWorkerResult = { failures, tested: combinations.length };

  parentPort?.postMessage(result);
}

if (parentPort) {
  const data = workerData as DryRunWorkerData;

  runWorker(data).catch((error: unknown) => {
    parentPort?.postMessage({ error: errorMessage(error) });
  });
}
