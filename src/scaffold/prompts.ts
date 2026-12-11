import { resolve } from 'node:path';

import { type CliOptions } from '../args';
import { type RuntimeInfo } from '../environment';
import { type CliIO } from '../io';
import { type PackageManagerAgent } from '../lib/package-manager-detection';
import {
  resolvePackageManager,
  resolveTestCommand,
  SUPPORTED_PACKAGE_MANAGERS,
  type SupportedPackageManager,
} from '../package-manager';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_LICENSE,
  DEFAULT_TEMPLATE,
  directoryFromName,
  nameFromDirectory,
  type PackageConfig,
  validatePackageName,
} from './config';

export interface CollectPackageConfigOptions {
  cwd: string;
  detectedAgent: null | PackageManagerAgent;
  io: CliIO;
  now?: () => Date;
  options: CliOptions;
  runtime: RuntimeInfo;
}

const PACKAGE_MANAGER_CHOICES = SUPPORTED_PACKAGE_MANAGERS.map((manager) => ({
  name: manager,
  value: manager,
}));

/**
 * Collects the package configuration from flags and interactive prompts.
 *
 * @param options Parsed flags, terminal I/O, runtime, and environment inputs.
 * @returns The resolved package configuration.
 * @throws {Error} When a required value is missing or a non-interactive run
 *   cannot prompt.
 */
export async function collectPackageConfig({
  cwd,
  detectedAgent,
  io,
  now = (): Date => new Date(),
  options,
  runtime,
}: CollectPackageConfigOptions): Promise<PackageConfig> {
  if (!io.isInteractive && !options.yes) {
    throw new Error('Cannot prompt in a non-interactive terminal. Pass --yes to use defaults.');
  }

  const fallbackPackageManager = resolvePackageManager({
    detectedAgent,
    requested: options.packageManager,
    runtime,
  });

  let packageName = options.name;

  if (!packageName && options.directory) {
    packageName = nameFromDirectory(resolve(cwd, options.directory));
  }

  if (!packageName) {
    if (options.yes) {
      throw new Error('Package name is required. Pass --name or a target directory.');
    }

    packageName = await io.promptText({
      message: 'Package name',
      validate: (value) => validatePackageName(value) ?? true,
    });
  }

  const nameError = validatePackageName(packageName);

  if (nameError) {
    throw new Error(nameError);
  }

  const targetDirectory = resolve(cwd, options.directory ?? `./${directoryFromName(packageName)}`);
  const description =
    options.description
    ?? (options.yes
      ? DEFAULT_DESCRIPTION
      : await io.promptText({
          default: DEFAULT_DESCRIPTION,
          message: 'Package description',
        }));
  const author =
    options.author
    ?? (options.yes
      ? ''
      : await io.promptText({
          default: '',
          message: 'Author (optional)',
        }));
  const packageManager =
    options.packageManager
    ?? (options.yes
      ? fallbackPackageManager
      : await io.promptSelect<SupportedPackageManager>({
          choices: PACKAGE_MANAGER_CHOICES,
          default: fallbackPackageManager,
          message: 'Package manager',
        }));
  const install =
    options.install
    ?? (options.yes
      ? true
      : await io.promptConfirm({
          default: true,
          message: 'Install dependencies?',
        }));
  const git =
    options.git
    ?? (options.yes
      ? true
      : await io.promptConfirm({
          default: true,
          message: 'Initialize a Git repository?',
        }));

  return {
    author,
    description,
    git,
    install,
    license: DEFAULT_LICENSE,
    packageManager,
    packageName,
    targetDirectory,
    template: DEFAULT_TEMPLATE,
    testCommand: resolveTestCommand(runtime),
    year: String(now().getFullYear()),
  };
}
