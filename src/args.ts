import { type ArgumentOption, createArgumentParser } from './lib/argument-parser';
import { isSupportedPackageManager, type SupportedPackageManager } from './package-manager';

export interface CliOptions {
  author?: string;
  description?: string;
  directory?: string;
  dryRun: boolean;
  git?: boolean;
  help: boolean;
  install?: boolean;
  keywords?: string;
  name?: string;
  packageManager?: SupportedPackageManager;
  yes: boolean;
}

export const HELP_TEXT = `Usage: create-js-pkg [directory] [options]

Scaffold a vanilla JavaScript package with Rollup.
The target directory defaults to the current directory.

Options:
  -n, --name <name>                Package name
  -d, --description <text>         Package description
  -k, --keywords <list>            Comma-separated package keywords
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

interface ValueOption {
  description: string;
  key: 'author' | 'description' | 'keywords' | 'name' | 'packageManager';
  long: string;
  short: string;
}

const VALUE_OPTIONS: readonly ValueOption[] = [
  { description: 'Package author', key: 'author', long: '--author', short: '-a' },
  { description: 'Package description', key: 'description', long: '--description', short: '-d' },
  { description: 'Package keywords', key: 'keywords', long: '--keywords', short: '-k' },
  { description: 'Package name', key: 'name', long: '--name', short: '-n' },
  {
    description: 'bun, npm, pnpm, or yarn',
    key: 'packageManager',
    long: '--package-manager',
    short: '-p',
  },
];

const PARSER_OPTIONS: readonly ArgumentOption[] = [
  ...VALUE_OPTIONS.map(({ description, long, short }) => ({
    description,
    long,
    short,
    value: true,
  })),
  { description: 'Accept defaults and skip prompts', long: '--yes', short: '-y' },
  { description: 'Print the plan without writing', long: '--dry-run' },
  { description: 'Skip dependency installation', long: '--no-install' },
  { description: 'Skip git init', long: '--no-git' },
  { description: 'Show this help message', long: '--help', short: '-h' },
];

const KNOWN_OPTION_KEYS = new Set([
  'a',
  'author',
  'd',
  'description',
  'dryRun',
  'git',
  'h',
  'help',
  'install',
  'k',
  'keywords',
  'n',
  'name',
  'p',
  'packageManager',
  'y',
  'yes',
]);

/**
 * Finds the value option matching an argument name.
 *
 * @param name Option spelling without the inline value.
 * @returns The matching value option, if any.
 */
function findValueOption(name: string): undefined | ValueOption {
  return VALUE_OPTIONS.find((option) => option.long === name || option.short === name);
}

/**
 * Reads string-valued options from the raw arguments.
 *
 * Cac hands numeric-looking values back as numbers, so the raw arguments are
 * the source of truth for names, descriptions, keywords, authors, and package
 * managers.
 *
 * @param argv Arguments after the executable.
 * @returns The value options that were present.
 * @throws {Error} When a value option is missing a value or names an
 *   unsupported package manager.
 */
function readValueOptions(argv: readonly string[]): Partial<CliOptions> {
  const values: Partial<CliOptions> = {};

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    if (argument === '--') {
      break;
    }

    const equalsIndex = argument.indexOf('=');
    const name = equalsIndex >= 0 ? argument.slice(0, equalsIndex) : argument;
    const option = findValueOption(name);

    if (!option) {
      continue;
    }

    let value = equalsIndex >= 0 ? argument.slice(equalsIndex + 1) : undefined;

    if (value === undefined) {
      value = argv[index + 1];

      if (!value || value.startsWith('-')) {
        throw new Error(`Missing value for ${name}`);
      }

      index += 1;
    }

    if (value === '') {
      throw new Error(`Missing value for ${name}`);
    }

    if (option.key === 'packageManager') {
      if (!isSupportedPackageManager(value)) {
        throw new Error(`Unsupported package manager: ${value}. Use bun, npm, pnpm, or yarn.`);
      }

      values.packageManager = value;
      continue;
    }

    values[option.key] = value;
  }

  return values;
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
  const parsed = createArgumentParser('create-js-pkg').parse(PARSER_OPTIONS, argv);

  for (const key of Object.keys(parsed.options)) {
    if (key !== '--' && !KNOWN_OPTION_KEYS.has(key)) {
      throw new Error(`Unknown argument: ${key.length > 1 ? `--${key}` : `-${key}`}`);
    }
  }

  const options: CliOptions = {
    ...readValueOptions(argv),
    dryRun: parsed.options.dryRun === true,
    help: parsed.options.help === true,
    yes: parsed.options.yes === true,
  };

  if (typeof parsed.options.install === 'boolean') {
    options.install = parsed.options.install;
  }

  if (typeof parsed.options.git === 'boolean') {
    options.git = parsed.options.git;
  }

  const positionals = [...parsed.args, ...((parsed.options['--'] as string[] | undefined) ?? [])];

  if (positionals.length > 1) {
    throw new Error('Only one target directory is allowed');
  }

  if (positionals.length === 1) {
    options.directory = positionals[0];
  }

  return options;
}
