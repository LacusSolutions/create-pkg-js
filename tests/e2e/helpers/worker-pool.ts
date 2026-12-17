import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

export interface WorkerFailure {
  id: string;
  message: string;
}

export interface ShardedRunOptions<TBase extends object> {
  baseData: TBase;
  maxWorkers?: number;
  workerUrl: URL;
}

export interface ShardedRunResult {
  failures: WorkerFailure[];
  tested: number;
}

interface WorkerMessage {
  error?: string;
  failures?: WorkerFailure[];
  tested?: number;
}

/**
 * Resolves the worker shard count for this machine.
 *
 * @param maxWorkers Upper bound on concurrent workers.
 * @returns Number of shards to run.
 */
export function defaultShardCount(maxWorkers = 8): number {
  return Math.max(1, Math.min(availableParallelism(), maxWorkers));
}

function runWorker(workerUrl: URL, data: object): Promise<WorkerMessage> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(fileURLToPath(workerUrl), { workerData: data });
    let settled = false;

    worker.once('message', (message: WorkerMessage) => {
      settled = true;

      if (message.error) {
        reject(new Error(message.error));

        return;
      }

      resolve(message);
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
        reject(new Error(`Worker exited with code ${code} before reporting`));
      }
    });
  });
}

/**
 * Runs sharded worker tasks and aggregates their failures.
 *
 * Each worker receives the base data plus its `shardCount` and `shardIndex`.
 *
 * @param options Worker URL, base worker data, and worker cap.
 * @returns Aggregated failures and tested count.
 */
export async function runShardedWorkers<TBase extends object>({
  baseData,
  maxWorkers,
  workerUrl,
}: ShardedRunOptions<TBase>): Promise<ShardedRunResult> {
  const shardCount = defaultShardCount(maxWorkers);
  const results = await Promise.all(
    Array.from({ length: shardCount }, (_, shardIndex) =>
      runWorker(workerUrl, { ...baseData, shardCount, shardIndex }),
    ),
  );

  return {
    failures: results.flatMap((result) => result.failures ?? []),
    tested: results.reduce((total, result) => total + (result.tested ?? 0), 0),
  };
}
