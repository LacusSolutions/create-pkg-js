import { isSupportedPackageManager, type SupportedPackageManager } from './package-manager';

export interface CliOptions {
  author?: string;
  description?: string;
  directory?: string;
  dryRun: boolean;
  git?: boolean;
  help: boolean;
  install?: boolean;
  name?: string;
  packageManager?: SupportedPackageManager;
  yes: boolean;
}

export const HELP_TEXT = `Usage: create-js-pkg [directory] [options]

Scaffold a vanilla JavaScript package with Rollup.

Options:
  -n, --name <name>                Package name
  -d, --description <text>         Package description
  -a, --author <name>              Package author
  -p, --package-manager <manager>  bun, npm, pnpm, or yarn
  -y, --yes                        Accept defaults and skip prompts
      --dry-run                    Print the plan without writing
      --no-install                 Skip dependency installation
      --no-git                     Skip git init
  -h, --help                       Show this help message

Examples:
  npx create-js-pkg my-package
  bunx create-js-pkg my-package --yes
  npx create-js-pkg --name my-package --dry-run`;

const VALUE_OPTIONS = {
  '-a': 'author',
  '-d': 'description',
  '-n': 'name',
  '-p': 'packageManager',
  '--author': 'author',
  '--description': 'description',
  '--name': 'name',
  '--package-manager': 'packageManager',
} as const;

type ValueKey = (typeof VALUE_OPTIONS)[keyof typeof VALUE_OPTIONS];
type ValueOption = keyof typeof VALUE_OPTIONS;

/**
 * Tells whether an option consumes a value.
 *
 * @param argument Option name.
 * @returns Whether the option is a value option.
 */
function isValueOption(argument: string): argument is ValueOption {
  return argument in VALUE_OPTIONS;
}

/**
 * Assigns a parsed value option.
 *
 * @param options Options being built.
 * @param key Destination property.
 * @param value Raw option value.
 */
function assignOption(options: CliOptions, key: ValueKey, value: string): void {
  if (key === 'packageManager') {
    if (!isSupportedPackageManager(value)) {
      throw new Error(`Unsupported package manager: ${value}. Use bun, npm, pnpm, or yarn.`);
    }

    options.packageManager = value;

    return;
  }

  options[key] = value;
}

/**
 * Parses CLI arguments.
 *
 * @param argv Arguments after the executable, e.g. `process.argv.slice(2)`.
 * @returns The parsed options.
 * @throws {Error} When an option is unknown, has no value, or is duplicated
 *   with another target directory.
 */
export function parseArgs(argv: readonly string[]): CliOptions {
  const options: CliOptions = { dryRun: false, help: false, yes: false };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    if (argument === '--help' || argument === '-h') {
      options.help = true;
      continue;
    }

    if (argument === '--yes' || argument === '-y') {
      options.yes = true;
      continue;
    }

    if (argument === '--dry-run') {
      options.dryRun = true;
      continue;
    }

    if (argument === '--no-install') {
      options.install = false;
      continue;
    }

    if (argument === '--no-git') {
      options.git = false;
      continue;
    }

    const equalsIndex = argument.indexOf('=');
    const option = equalsIndex >= 0 ? argument.slice(0, equalsIndex) : argument;
    const inlineValue = equalsIndex >= 0 ? argument.slice(equalsIndex + 1) : undefined;

    if (isValueOption(option)) {
      let value = inlineValue;

      if (value === undefined) {
        value = argv[index + 1];

        if (!value || value.startsWith('-')) {
          throw new Error(`Missing value for ${option}`);
        }

        index += 1;
      }

      if (value === '') {
        throw new Error(`Missing value for ${option}`);
      }

      assignOption(options, VALUE_OPTIONS[option], value);
      continue;
    }

    if (argument.startsWith('-')) {
      throw new Error(`Unknown argument: ${argument}`);
    }

    if (options.directory) {
      throw new Error('Only one target directory is allowed');
    }

    options.directory = argument;
  }

  return options;
}
