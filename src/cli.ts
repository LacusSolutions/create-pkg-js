import { confirm, isCancel, select, text } from '@clack/prompts';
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
import { createConsolaLogger } from './lib/logger';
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
 * Returns a prompt answer, turning a user cancellation into an error.
 *
 * @param answer Value returned by a clack prompt.
 * @returns The answer when the prompt completed.
 * @throws {Error} When the user cancels the prompt.
 */
function unwrapPrompt<T>(answer: symbol | T): Exclude<T, symbol> {
  if (isCancel(answer)) {
    throw new Error('Operation cancelled.');
  }

  return answer as Exclude<T, symbol>;
}

/**
 * The select options accepted by the clack prompt, derived from its signature.
 */
type SelectChoices<T extends string> = Parameters<typeof select<T>>[0]['options'];

/**
 * Builds the real terminal I/O used by the executable entry point.
 *
 * @returns Printing and prompting functions bound to the current process.
 */
export function createDefaultIO(): CliIO {
  const logger = createConsolaLogger();

  return {
    isInteractive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
    print: (message: string): void => {
      logger.log(message);
    },
    promptConfirm: async (options: PromptConfirmOptions) =>
      unwrapPrompt(await confirm({ initialValue: options.default, message: options.message })),
    promptSelect: async <T extends string>(options: PromptSelectOptions<T>): Promise<T> =>
      unwrapPrompt(
        await select<T>({
          initialValue: options.default,
          message: options.message,
          options: options.choices.map((choice) => ({
            hint: choice.description,
            label: choice.name,
            value: choice.value,
          })) as SelectChoices<T>,
        }),
      ),
    promptText: async (options: PromptTextOptions): Promise<string> => {
      const { validate } = options;

      return unwrapPrompt(
        await text({
          defaultValue: options.default,
          message: options.message,
          validate:
            validate === undefined
              ? undefined
              : (value): string | undefined => {
                  const result = validate(value ?? '');

                  return result === true ? undefined : result;
                },
        }),
      );
    },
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
