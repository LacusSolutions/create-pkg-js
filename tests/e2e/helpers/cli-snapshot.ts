import { run } from '../../../src/cli';
import { createFakeCommandRunner, createFakeIO, type FakeCommandCall } from '../../helpers/fakes';
import { createMatrixFileSystem, type TemplateSeed } from './matrix-filesystem';
import { createMatrixDependencies } from './matrix-validation';

export interface CliSnapshot {
  calls: FakeCommandCall[];
  captures: FakeCommandCall[];
  files: Map<string, string>;
  output: string;
  promptMessages: string[];
  warnings: string[];
}

/**
 * Runs the CLI with deterministic matrix adapters and captures every effect.
 *
 * @param args CLI arguments after the executable.
 * @param targetDirectory Absolute target directory.
 * @param seed Template seed for the in-memory filesystem.
 * @returns Captured files, commands, output, and prompts.
 */
export async function runCliSnapshot(
  args: readonly string[],
  targetDirectory: string,
  seed: TemplateSeed,
): Promise<CliSnapshot> {
  const fileSystem = createMatrixFileSystem(seed);
  const commands = createFakeCommandRunner();
  const io = createFakeIO();

  await run(args, io, createMatrixDependencies(fileSystem, commands));

  const files = new Map(
    [...fileSystem.readTargetFiles(targetDirectory).entries()].sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  );

  return {
    calls: commands.calls,
    captures: commands.captures,
    files,
    output: io.output.join('\n'),
    promptMessages: io.promptMessages,
    warnings: io.warnings,
  };
}
