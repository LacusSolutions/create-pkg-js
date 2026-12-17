import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict';

import { run } from '../../../src/cli';
import { createFakeCommandRunner, createFakeIO } from '../../helpers/fakes';
import { buildCliArguments, type FeatureCombination, matrixTargetDirectory } from './combinations';
import { createMatrixFileSystem, type TemplateSeed } from './matrix-filesystem';
import { createMatrixDependencies } from './matrix-validation';

const MATRIX_AUTHOR = ['--author', 'Matrix Author'];

/**
 * Verifies that `--dry-run` reports exactly the files and commands that apply
 * writes and runs, without touching the filesystem or spawning processes.
 *
 * @param combination Valid feature combination.
 * @param seed Template seed for the in-memory filesystem.
 * @throws {Error} When dry-run output disagrees with the applied project or
 *   when dry-run has side effects.
 */
export async function validateDryRunParity(
  combination: FeatureCombination,
  seed: TemplateSeed,
): Promise<void> {
  const applyTarget = matrixTargetDirectory(combination, 'apply');
  const applyFileSystem = createMatrixFileSystem(seed);
  const applyCommands = createFakeCommandRunner();
  const applyIO = createFakeIO();

  await run(
    [...buildCliArguments(combination, applyTarget), ...MATRIX_AUTHOR],
    applyIO,
    createMatrixDependencies(applyFileSystem, applyCommands),
  );

  const dryRunTarget = matrixTargetDirectory(combination, 'dry-run');
  const dryRunFileSystem = createMatrixFileSystem(seed);
  const dryRunCommands = createFakeCommandRunner();
  const dryRunIO = createFakeIO();

  await run(
    [...buildCliArguments(combination, dryRunTarget), ...MATRIX_AUTHOR, '--dry-run'],
    dryRunIO,
    createMatrixDependencies(dryRunFileSystem, dryRunCommands),
  );

  strictEqual(applyIO.promptMessages.length, 0, 'Apply mode must not prompt');
  strictEqual(applyIO.warnings.length, 0, 'Apply mode must not warn');
  strictEqual(dryRunIO.promptMessages.length, 0, 'Dry run must not prompt');
  strictEqual(dryRunIO.warnings.length, 0, 'Dry run must not warn');

  deepStrictEqual(applyCommands.captures, [], 'Apply mode must not read Git identity');
  deepStrictEqual(dryRunCommands.captures, [], 'Dry run must not spawn processes');
  deepStrictEqual(dryRunCommands.calls, [], 'Dry run must not run commands');
  strictEqual(dryRunFileSystem.filesWritten.size, 0, 'Dry run must not write files');
  strictEqual(await dryRunFileSystem.exists(dryRunTarget), false, 'Dry run must not create target');

  const appliedFiles = applyFileSystem.readTargetFiles(applyTarget);

  ok(appliedFiles.size > 0, 'Apply mode must write files');

  const expectedApplyCalls = combination.git
    ? [{ args: ['init'], command: 'git', cwd: applyTarget }]
    : [];

  deepStrictEqual(applyCommands.calls, expectedApplyCalls, 'Apply commands mismatch');

  const plan = dryRunIO.output.find((entry) => entry.startsWith('Dry run — no files written.'));

  ok(plan !== undefined, 'Dry run output must contain the plan');

  const expectedLines = [
    'Dry run — no files written.',
    `Target: ${dryRunTarget}`,
    '',
    'Files:',
    ...[...appliedFiles.keys()].map((path) => `  ${path}`),
    '',
    'Commands:',
    ...(combination.git ? ['  git init'] : ['  none']),
  ];

  deepStrictEqual(plan.split('\n'), expectedLines, 'Dry run plan differs from applied project');
}
