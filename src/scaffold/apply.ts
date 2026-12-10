import { join } from 'node:path';

import { type CommandRunner } from '../adapters/commands';
import { type FileSystem } from '../adapters/filesystem';
import { type ScaffoldPlan } from './plan';

/**
 * Ensures the target is missing, an empty directory, or reusable.
 *
 * @param fileSystem Filesystem adapter.
 * @param targetDirectory Absolute target directory.
 * @throws {Error} When the target is a file or a non-empty directory.
 */
export async function assertTargetAvailable(
  fileSystem: FileSystem,
  targetDirectory: string,
): Promise<void> {
  if (!(await fileSystem.exists(targetDirectory))) {
    return;
  }

  if (!(await fileSystem.isDirectory(targetDirectory))) {
    throw new Error(`Target path exists and is not a directory: ${targetDirectory}`);
  }

  const entries = await fileSystem.readDirectory(targetDirectory);

  if (entries.length > 0) {
    throw new Error(
      `Target directory is not empty: ${targetDirectory}. Choose an empty directory.`,
    );
  }
}

/**
 * Writes the plan's files and runs its commands in order.
 *
 * @param plan Scaffold plan.
 * @param fileSystem Filesystem adapter.
 * @param commandRunner Command adapter.
 */
export async function applyScaffoldPlan(
  plan: ScaffoldPlan,
  fileSystem: FileSystem,
  commandRunner: CommandRunner,
): Promise<void> {
  await fileSystem.mkdir(plan.targetDirectory);

  for (const file of plan.files) {
    await fileSystem.writeFile(join(plan.targetDirectory, file.path), file.contents);
  }

  for (const command of plan.commands) {
    await commandRunner.run(command.command, command.args, {
      cwd: plan.targetDirectory,
    });
  }
}
