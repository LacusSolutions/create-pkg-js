import { input } from '@inquirer/prompts';
import pc from 'picocolors';

import { HELP_TEXT, parseArgs } from './args';
import { renderBanner } from './banner';
import { detectPackageManager, detectRuntime, type RuntimeInfo } from './environment';

export interface CliIO {
  isInteractive: boolean;
  print: (message: string) => void;
  promptName: (question: string) => Promise<string>;
}

/**
 * Formats the runtime info for display.
 *
 * @param runtime Detected runtime.
 * @returns A human-readable label, e.g. `Bun 1.4.5`.
 */
export function formatRuntime(runtime: RuntimeInfo): string {
  return runtime.name === 'bun' ? `Bun ${runtime.version}` : `Node.js ${runtime.version}`;
}

/**
 * Builds the real terminal I/O used by the executable entry point.
 *
 * @returns Printing and prompting functions bound to the current process.
 */
export function createDefaultIO(): CliIO {
  return {
    isInteractive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
    print: (message: string): void => {
      console.info(message);
    },
    promptName: (question) => input({ default: 'World', message: question }),
  };
}

/**
 * Runs the CLI.
 *
 * @param argv Arguments after the executable, e.g. `process.argv.slice(2)`.
 * @param io Terminal I/O, injectable for testing.
 * @returns A promise that resolves when the interaction is over.
 */
export async function run(
  argv: readonly string[] = process.argv.slice(2),
  io: CliIO = createDefaultIO(),
): Promise<void> {
  const options = parseArgs(argv);

  if (options.help) {
    io.print(HELP_TEXT);

    return;
  }

  const runtime = detectRuntime();
  const packageManager = await detectPackageManager();

  io.print(renderBanner());
  io.print('');
  io.print(`${pc.green('●')} Runtime:          ${pc.bold(formatRuntime(runtime))}`);
  io.print(`${pc.blue('●')} Package manager:  ${pc.bold(packageManager.agent ?? 'unknown')}`);
  io.print(`${pc.blue('●')} Run it with:      ${pc.bold(packageManager.invoker)}`);
  io.print('');

  const name =
    options.name ?? (io.isInteractive ? await io.promptName('What is your name?') : 'World');
  const displayName = name.trim() || 'World';

  io.print(`${pc.cyan('→')} Hello, ${pc.bold(displayName)}!`);
}
