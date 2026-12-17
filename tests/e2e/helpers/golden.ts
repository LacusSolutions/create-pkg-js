import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { run } from '../../../src/cli';
import { createFakeCommandRunner, createFakeIO } from '../../helpers/fakes';
import { buildCliArguments, matrixTargetDirectory } from './combinations';
import { type GoldenTestCase } from './golden-cases';
import { createMatrixFileSystem, type TemplateSeed } from './matrix-filesystem';
import { createMatrixDependencies } from './matrix-validation';

export const GOLDEN_ROOT = fileURLToPath(new URL('../fixtures/golden/', import.meta.url));

interface GoldenFixtureFile {
  files: Record<string, string>;
}

function fixturePath(caseId: string): string {
  return join(GOLDEN_ROOT, `${caseId}.json`);
}

/**
 * Generates the full project file tree for a golden case through the CLI.
 *
 * @param testCase Golden test case.
 * @param seed Template seed for the in-memory filesystem.
 * @returns Generated files keyed by project-relative path.
 * @throws {Error} When the CLI prompts, warns, or fails.
 */
export async function generateGoldenProjectFiles(
  testCase: GoldenTestCase,
  seed: TemplateSeed,
): Promise<Map<string, string>> {
  const target = matrixTargetDirectory(testCase.combination, 'golden');
  const fileSystem = createMatrixFileSystem(seed);
  const commands = createFakeCommandRunner();
  const io = createFakeIO();

  await run(
    buildCliArguments(testCase.combination, target),
    io,
    createMatrixDependencies(fileSystem, commands),
  );

  if (io.promptMessages.length > 0 || io.warnings.length > 0) {
    throw new Error(`Golden case ${testCase.id} must run without prompts or warnings`);
  }

  return fileSystem.readTargetFiles(target);
}

/**
 * Reads a golden fixture JSON file into a project-relative file map.
 *
 * @param caseId Golden case identifier.
 * @returns Fixture files keyed by project-relative path.
 * @throws {Error} When the fixture is missing or malformed.
 */
export async function readGoldenFixture(caseId: string): Promise<Map<string, string>> {
  let contents: string;

  try {
    contents = await readFile(fixturePath(caseId), 'utf8');
  } catch {
    throw new Error(`Missing golden fixture "${caseId}". Run bun run test:e2e:update-golden.`);
  }

  const parsed = JSON.parse(contents) as GoldenFixtureFile;

  if (
    typeof parsed !== 'object'
    || parsed === null
    || typeof parsed.files !== 'object'
    || parsed.files === null
    || Array.isArray(parsed.files)
    || !Object.values(parsed.files).every((value) => typeof value === 'string')
  ) {
    throw new Error(`Invalid golden fixture "${caseId}"`);
  }

  return new Map(Object.entries(parsed.files));
}

/**
 * Replaces a golden fixture with the given generated files.
 *
 * @param caseId Golden case identifier.
 * @param files Generated files keyed by project-relative path.
 */
export async function writeGoldenFixture(
  caseId: string,
  files: ReadonlyMap<string, string>,
): Promise<void> {
  const orderedFiles = Object.fromEntries(
    [...files.entries()].sort(([left], [right]) => left.localeCompare(right)),
  );
  const payload: GoldenFixtureFile = { files: orderedFiles };

  await rm(join(GOLDEN_ROOT, caseId), { force: true, recursive: true });
  await mkdir(GOLDEN_ROOT, { recursive: true });
  await writeFile(fixturePath(caseId), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}
