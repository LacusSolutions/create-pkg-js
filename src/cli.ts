import { HELP_TEXT, parseArgs } from './args';
import { renderBanner } from './banner';
import {
  detectPackageManager,
  detectRuntime,
  type RuntimeInfo,
  type RuntimeVersions,
} from './environment';
import { type CliIO } from './io';
import { type Colors, createColors } from './lib/colors';
import { type CommandRunner, createCommandRunner } from './lib/commands';
import { createNodeFileSystem, type FileSystem } from './lib/filesystem';
import { createConsolaLogger } from './lib/logger';
import { createNpmRegistry, type PackageRegistry } from './lib/npm-registry';
import { createClackPrompter } from './lib/prompts';
import { createTerminal, type Terminal } from './lib/terminal';
import { DEFAULT_TEMPLATE_ROOT } from './paths';
import { applyScaffoldPlan, assertTargetAvailable } from './scaffold/apply';
import { formatAuthor, resolveTargetDirectory } from './scaffold/config';
import { resolveTestScripts } from './scaffold/features/test-runners';
import { readGitIdentity } from './scaffold/git-identity';
import { buildScaffoldPlan, formatScaffoldPlan } from './scaffold/plan';
import { collectPackageConfig } from './scaffold/prompts';
import { loadFeatureTemplates, loadTemplate } from './scaffold/template';
import { readPackageVersion } from './version';

export type { CliIO } from './io';

export interface CliDependencies {
  colors?: Colors;
  commands?: CommandRunner;
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  fs?: FileSystem;
  now?: () => Date;
  registry?: PackageRegistry;
  templateRoot?: string;
  terminal?: Terminal;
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
  const logger = createConsolaLogger();
  const prompter = createClackPrompter();

  return {
    isInteractive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
    print: (message: string): void => {
      logger.log(message);
    },
    promptConfirm: prompter.confirm,
    promptMultiSelect: prompter.multiselect,
    promptSelect: prompter.select,
    promptText: prompter.text,
    warn: (message: string): void => {
      logger.warn(message);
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
  const colors = dependencies.colors ?? createColors();
  const terminal = dependencies.terminal ?? createTerminal();
  const fileSystem = dependencies.fs ?? createNodeFileSystem();
  const now = dependencies.now ?? ((): Date => new Date());
  const version = await readPackageVersion(fileSystem);

  if (io.isInteractive) {
    terminal.clear();
  }

  io.print(
    renderBanner(version, {
      colors,
      columns: terminal.columns(),
      year: now().getFullYear(),
    }),
  );
  io.print('');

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
  const targetDirectory = resolveTargetDirectory(cwd, options.directory);
  const commandRunner = dependencies.commands ?? createCommandRunner();

  await assertTargetAvailable(fileSystem, targetDirectory);

  const gitIdentity = options.author === undefined ? await readGitIdentity(commandRunner) : null;
  const defaultAuthor = gitIdentity ? formatAuthor(gitIdentity.name, gitIdentity.email) : '';

  const config = await collectPackageConfig({
    colors,
    cwd,
    defaultAuthor,
    detectedAgent: detected.agent,
    io,
    now,
    options,
    registry: dependencies.registry ?? createNpmRegistry(),
    runtime,
  });

  io.print(`${colors.green('●')} Runtime:          ${colors.bold(formatRuntime(runtime))}`);
  io.print(`${colors.blue('●')} Package manager:  ${colors.bold(config.packageManager)}`);
  io.print(`${colors.blue('●')} Target:           ${colors.bold(config.targetDirectory)}`);
  io.print('');

  const templateRoot = dependencies.templateRoot ?? DEFAULT_TEMPLATE_ROOT;
  const template = await loadTemplate(templateRoot, config.template, fileSystem);
  const featureTemplates = config.features
    ? await loadFeatureTemplates(templateRoot, fileSystem)
    : {};
  const plan = buildScaffoldPlan(config, template, featureTemplates);

  if (options.dryRun) {
    io.print(formatScaffoldPlan(plan));

    return;
  }

  await applyScaffoldPlan(plan, fileSystem, commandRunner);

  io.print(
    `${colors.cyan('→')} Created ${colors.bold(config.packageName)} in ${config.targetDirectory}`,
  );
  io.print('');
  io.print('Next steps:');

  if (!config.install) {
    io.print(`  ${config.packageManager} install`);
  }

  io.print(`  ${config.packageManager} run build`);

  if (config.features) {
    const { features } = config;
    const testScripts = resolveTestScripts(features);

    if (features.typescript) {
      io.print(`  ${config.packageManager} run type-check`);
    }

    if (features.eslint) {
      io.print(`  ${config.packageManager} run lint`);
    }

    ['test', 'test:watch', 'test:coverage'].forEach((script) => {
      if (testScripts[script] !== undefined) {
        io.print(`  ${config.packageManager} run ${script}`);
      }
    });

    if (features.semanticRelease) {
      io.print(`  ${config.packageManager} run release`);
    }
  } else {
    io.print(`  ${config.testCommand}`);
  }
}
