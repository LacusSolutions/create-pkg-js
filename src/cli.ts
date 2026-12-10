import { confirm, input, select } from '@inquirer/prompts';
import pc from 'picocolors';

import { type CommandRunner, createCommandRunner } from './adapters/commands';
import { createNodeFileSystem, type FileSystem } from './adapters/filesystem';
import { HELP_TEXT, parseArgs } from './args';
import { renderBanner } from './banner';
import {
  detectPackageManager,
  detectRuntime,
  type RuntimeInfo,
  type RuntimeVersions,
} from './environment';
import {
  type CliIO,
  type PromptConfirmOptions,
  type PromptSelectOptions,
  type PromptTextOptions,
} from './io';
import { DEFAULT_TEMPLATE_ROOT } from './paths';
import { applyScaffoldPlan, assertTargetAvailable } from './scaffold/apply';
import { buildScaffoldPlan, formatScaffoldPlan } from './scaffold/plan';
import { collectPackageConfig } from './scaffold/prompts';
import { loadTemplate } from './scaffold/template';

export type { CliIO } from './io';

export interface CliDependencies {
  commands?: CommandRunner;
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  fs?: FileSystem;
  now?: () => Date;
  templateRoot?: string;
  versions?: RuntimeVersions;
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
    promptConfirm: (options: PromptConfirmOptions) =>
      confirm({ default: options.default, message: options.message }),
    promptSelect: <T extends string>(options: PromptSelectOptions<T>) =>
      select<T>({
        choices: options.choices.map((choice) => ({
          description: choice.description,
          name: choice.name,
          value: choice.value,
        })),
        default: options.default,
        message: options.message,
      }),
    promptText: (options: PromptTextOptions) =>
      input({
        default: options.default,
        message: options.message,
        validate: options.validate,
      }),
  };
}

/**
 * Runs the CLI.
 *
 * @param argv Arguments after the executable, e.g. `process.argv.slice(2)`.
 * @param io Terminal I/O, injectable for testing.
 * @param dependencies Environment and side-effect adapters, injectable for
 *   testing.
 * @returns A promise that resolves when the interaction is over.
 */
export async function run(
  argv: readonly string[] = process.argv.slice(2),
  io: CliIO = createDefaultIO(),
  dependencies: CliDependencies = {},
): Promise<void> {
  const options = parseArgs(argv);

  if (options.help) {
    io.print(HELP_TEXT);

    return;
  }

  const cwd = dependencies.cwd ?? process.cwd();
  const env = dependencies.env ?? process.env;
  const versions = dependencies.versions ?? (process.versions as RuntimeVersions);
  const runtime = detectRuntime(versions);
  const detected = await detectPackageManager({ cwd, env });

  io.print(renderBanner());
  io.print('');

  const config = await collectPackageConfig({
    cwd,
    detectedAgent: detected.agent,
    io,
    now: dependencies.now,
    options,
    runtime,
  });
  const fileSystem = dependencies.fs ?? createNodeFileSystem();
  const commandRunner = dependencies.commands ?? createCommandRunner();

  await assertTargetAvailable(fileSystem, config.targetDirectory);

  io.print(`${pc.green('●')} Runtime:          ${pc.bold(formatRuntime(runtime))}`);
  io.print(`${pc.blue('●')} Package manager:  ${pc.bold(config.packageManager)}`);
  io.print(`${pc.blue('●')} Target:           ${pc.bold(config.targetDirectory)}`);
  io.print('');

  const template = await loadTemplate(
    dependencies.templateRoot ?? DEFAULT_TEMPLATE_ROOT,
    config.template,
    fileSystem,
  );
  const plan = buildScaffoldPlan(config, template);

  if (options.dryRun) {
    io.print(formatScaffoldPlan(plan));

    return;
  }

  await applyScaffoldPlan(plan, fileSystem, commandRunner);

  io.print(`${pc.cyan('→')} Created ${pc.bold(config.packageName)} in ${config.targetDirectory}`);
  io.print('');
  io.print('Next steps:');

  if (!config.install) {
    io.print(`  ${config.packageManager} install`);
  }

  io.print(`  ${config.packageManager} run build`);
  io.print(`  ${config.testCommand}`);
}
