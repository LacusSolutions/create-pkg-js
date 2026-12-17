import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import { resolve } from 'node:path';

import { type CliDependencies, run } from '../../../src/cli';
import { type PackageRegistry } from '../../../src/lib/npm-registry';
import { DEFAULT_TEMPLATE_ROOT } from '../../../src/paths';
import {
  createFakeColors,
  createFakeCommandRunner,
  createFakeIO,
  createFakePackageRegistry,
  type FakeCommandCall,
  type FakeCommandRunner,
} from '../../helpers/fakes';
import {
  buildCliArguments,
  buildInteractiveAnswers,
  expectedInteractivePromptCount,
  type FeatureCombination,
  matrixTargetDirectory,
} from './combinations';
import { assertGeneratedProject, assertScaffoldOutput } from './expectations';
import {
  createMatrixFileSystem,
  type MatrixFileSystem,
  type TemplateSeed,
} from './matrix-filesystem';
import { assertGeneratedFileSyntax } from './syntax';

export const MATRIX_CWD = resolve('/work');

/**
 * Builds deterministic CLI dependencies backed by the matrix filesystem.
 *
 * @param fs In-memory matrix filesystem.
 * @param commands Recording command runner.
 * @param registry Package registry fake.
 * @returns Dependencies accepted by `run()`.
 */
export function createMatrixDependencies(
  fs: MatrixFileSystem,
  commands: FakeCommandRunner,
  registry: PackageRegistry = createFakePackageRegistry(),
): CliDependencies {
  return {
    colors: createFakeColors(),
    commands,
    cwd: MATRIX_CWD,
    env: {},
    fs,
    now: (): Date => new Date(2026, 11, 10),
    registry,
    templateRoot: DEFAULT_TEMPLATE_ROOT,
    terminal: {
      clear: (): void => {},
      columns: (): number => 120,
    },
    versions: { bun: '1.4.5', node: '24.13.1' },
  };
}

function commandSignature(calls: readonly FakeCommandCall[]): string[] {
  return calls.map((call) => `${call.command} ${call.args.join(' ')}`);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Runs one feature combination through both the flag-driven and the fully
 * interactive CLI flows and verifies their generated projects match.
 *
 * @param combination Valid feature combination.
 * @param seed Template seed for the in-memory filesystem.
 * @throws {Error} When either flow fails or their outputs disagree.
 */
export async function validateCombination(
  combination: FeatureCombination,
  seed: TemplateSeed,
): Promise<void> {
  const cliTarget = matrixTargetDirectory(combination, 'cli');
  const interactiveTarget = matrixTargetDirectory(combination, 'interactive');

  const cliFileSystem = createMatrixFileSystem(seed);
  const cliCommands = createFakeCommandRunner();
  const cliIO = createFakeIO();

  await run(
    buildCliArguments(combination, cliTarget),
    cliIO,
    createMatrixDependencies(cliFileSystem, cliCommands),
  );

  const interactiveFileSystem = createMatrixFileSystem(seed);
  const interactiveCommands = createFakeCommandRunner();
  const interactiveIO = createFakeIO(buildInteractiveAnswers(combination));

  await run(
    [interactiveTarget],
    interactiveIO,
    createMatrixDependencies(interactiveFileSystem, interactiveCommands),
  );

  strictEqual(cliIO.promptMessages.length, 0, 'CLI mode must not prompt');
  strictEqual(cliIO.warnings.length, 0, 'CLI mode must not warn');
  strictEqual(interactiveIO.warnings.length, 0, 'Interactive mode must not warn');
  strictEqual(
    interactiveIO.promptMessages.length,
    expectedInteractivePromptCount(combination),
    'Interactive prompt count mismatch',
  );

  const cliFiles = cliFileSystem.readTargetFiles(cliTarget);
  const interactiveFiles = interactiveFileSystem.readTargetFiles(interactiveTarget);

  deepStrictEqual(
    [...cliFiles.entries()].sort(([left], [right]) => left.localeCompare(right)),
    [...interactiveFiles.entries()].sort(([left], [right]) => left.localeCompare(right)),
    'Interactive project differs from CLI project',
  );

  deepStrictEqual(
    commandSignature(cliCommands.calls),
    combination.git ? ['git init'] : [],
    'CLI commands mismatch',
  );
  deepStrictEqual(
    commandSignature(interactiveCommands.calls),
    combination.git ? ['git init'] : [],
    'Interactive commands mismatch',
  );
  deepStrictEqual(
    commandSignature(cliCommands.captures),
    ['git config --global --get user.name', 'git config --global --get user.email'],
    'CLI Git identity lookups mismatch',
  );
  deepStrictEqual(
    commandSignature(interactiveCommands.captures),
    ['git config --global --get user.name', 'git config --global --get user.email'],
    'Interactive Git identity lookups mismatch',
  );

  assertGeneratedProject(combination, cliFiles);
  assertGeneratedFileSyntax(cliFiles);

  const cliOutput = cliIO.output.join('\n');

  assertScaffoldOutput(combination, cliTarget, cliOutput);

  const interactiveOutput = interactiveIO.output
    .join('\n')
    .replaceAll(interactiveTarget, cliTarget);

  deepStrictEqual(interactiveOutput, cliOutput, 'Interactive output differs from CLI output');
}

export { errorMessage };
