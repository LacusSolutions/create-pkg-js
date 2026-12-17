import { type ArgumentOption, createArgumentParser } from './lib/argument-parser';
import { isSupportedPackageManager, type SupportedPackageManager } from './package-manager';
import { parseHuskyHooksList } from './scaffold/features/catalog';
import {
  ESLINT_PRESETS,
  type EslintPreset,
  REACT_MIN_VERSIONS,
  type ReactMinVersion,
  TEST_LOCATIONS,
  type TestLocation,
} from './scaffold/features/types';

export interface CliOptions {
  author?: string;
  bunTest?: boolean;
  commitlint?: boolean;
  description?: string;
  directory?: string;
  dryRun: boolean;
  eslint?: boolean;
  eslintConfig?: EslintPreset;
  git?: boolean;
  help: boolean;
  husky?: boolean;
  huskyHooks?: string;
  install?: boolean;
  jest?: boolean;
  keywords?: string;
  lintStaged?: boolean;
  name?: string;
  nodeTest?: boolean;
  packageManager?: SupportedPackageManager;
  react?: boolean;
  reactMinVersion?: ReactMinVersion;
  semanticRelease?: boolean;
  testLocation?: TestLocation;
  typescript?: boolean;
  vitest?: boolean;
  yes: boolean;
}

export const HELP_TEXT = `Usage: create-js-pkg [directory] [options]

Scaffold a JavaScript or TypeScript package with composable tooling.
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
      --typescript                 Use TypeScript
      --no-typescript              Use JavaScript
      --react                      Use React
      --no-react                   Do not use React
      --react-min-version <v>      19, 18, 17, or 16.8
      --eslint                     Use ESLint
      --no-eslint                  Do not use ESLint
      --eslint-config <preset>     node, browser, sharedNodeAndBrowser, react, vue, or next
      --husky                      Use Husky for Git hooks
      --no-husky                   Do not use Husky
      --husky-hooks <list>         commitlint, lint-staged, or quality
      --commitlint                 Use Commitlint
      --no-commitlint              Do not use Commitlint
      --lint-staged                Use lint-staged
      --no-lint-staged             Do not use lint-staged
      --semantic-release           Use Semantic Release
      --no-semantic-release        Do not use Semantic Release
      --node-test                  Use Node.js test runner
      --no-node-test               Do not use Node.js test runner
      --bun-test                   Use Bun test runner
      --no-bun-test                Do not use Bun test runner
      --vitest                     Use Vitest
      --no-vitest                  Do not use Vitest
      --jest                       Use Jest
      --no-jest                    Do not use Jest
      --test-location <location>   tests, colocated, or src-tests
  -h, --help                       Show this help message

Examples:
  npx create-js-pkg my-package
  bunx create-js-pkg my-package --yes
  npx create-js-pkg --name my-package --typescript --eslint --dry-run`;

interface ValueOption {
  description: string;
  key:
    | 'author'
    | 'description'
    | 'eslintConfig'
    | 'huskyHooks'
    | 'keywords'
    | 'name'
    | 'packageManager'
    | 'reactMinVersion'
    | 'testLocation';
  long: string;
  short?: string;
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
  { description: 'ESLint config preset', key: 'eslintConfig', long: '--eslint-config' },
  { description: 'Husky hook presets', key: 'huskyHooks', long: '--husky-hooks' },
  { description: 'Minimum React version', key: 'reactMinVersion', long: '--react-min-version' },
  { description: 'Test file location', key: 'testLocation', long: '--test-location' },
];

interface BooleanFlagSpec {
  key:
    | 'bunTest'
    | 'commitlint'
    | 'eslint'
    | 'husky'
    | 'jest'
    | 'lintStaged'
    | 'nodeTest'
    | 'react'
    | 'semanticRelease'
    | 'typescript'
    | 'vitest';
  negative: string;
  positive: string;
}

const BOOLEAN_FLAGS: readonly BooleanFlagSpec[] = [
  { key: 'typescript', positive: '--typescript', negative: '--no-typescript' },
  { key: 'react', positive: '--react', negative: '--no-react' },
  { key: 'eslint', positive: '--eslint', negative: '--no-eslint' },
  { key: 'husky', positive: '--husky', negative: '--no-husky' },
  { key: 'semanticRelease', positive: '--semantic-release', negative: '--no-semantic-release' },
  { key: 'nodeTest', positive: '--node-test', negative: '--no-node-test' },
  { key: 'bunTest', positive: '--bun-test', negative: '--no-bun-test' },
  { key: 'vitest', positive: '--vitest', negative: '--no-vitest' },
  { key: 'jest', positive: '--jest', negative: '--no-jest' },
  { key: 'commitlint', positive: '--commitlint', negative: '--no-commitlint' },
  { key: 'lintStaged', positive: '--lint-staged', negative: '--no-lint-staged' },
];

const RUNNER_FLAGS: ReadonlyArray<{
  key: 'bunTest' | 'jest' | 'nodeTest' | 'vitest';
  name: string;
}> = [
  { key: 'nodeTest', name: 'Node test' },
  { key: 'bunTest', name: 'Bun test' },
  { key: 'jest', name: 'Jest' },
  { key: 'vitest', name: 'Vitest' },
];

const PARSER_OPTIONS: readonly ArgumentOption[] = [
  ...VALUE_OPTIONS.map(({ description, long, short }) => ({
    description,
    long,
    short,
    value: true,
  })),
  ...BOOLEAN_FLAGS.flatMap(({ key, negative, positive }) => [
    { description: `Enable ${key}`, long: positive },
    { description: `Disable ${key}`, long: negative },
  ]),
  { description: 'Accept defaults and skip prompts', long: '--yes', short: '-y' },
  { description: 'Print the plan without writing', long: '--dry-run' },
  { description: 'Skip dependency installation', long: '--no-install' },
  { description: 'Skip git init', long: '--no-git' },
  { description: 'Show this help message', long: '--help', short: '-h' },
];

const KNOWN_OPTION_KEYS = new Set([
  'a',
  'author',
  'bunTest',
  'commitlint',
  'd',
  'description',
  'dryRun',
  'eslint',
  'eslintConfig',
  'git',
  'h',
  'help',
  'husky',
  'huskyHooks',
  'install',
  'jest',
  'k',
  'keywords',
  'lintStaged',
  'n',
  'name',
  'nodeTest',
  'p',
  'packageManager',
  'react',
  'reactMinVersion',
  'semanticRelease',
  'testLocation',
  'typescript',
  'vitest',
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

    switch (option.key) {
      case 'eslintConfig':
        if (!(ESLINT_PRESETS as readonly string[]).includes(value)) {
          throw new Error(
            `Unsupported ESLint config "${value}". Expected one of: node, browser, sharedNodeAndBrowser, react, vue, next`,
          );
        }

        values.eslintConfig = value as EslintPreset;
        break;

      case 'huskyHooks':
        parseHuskyHooksList(value);
        values.huskyHooks = value;
        break;

      case 'packageManager':
        if (!isSupportedPackageManager(value)) {
          throw new Error(`Unsupported package manager: ${value}. Use bun, npm, pnpm, or yarn.`);
        }

        values.packageManager = value;
        break;

      case 'reactMinVersion':
        if (!(REACT_MIN_VERSIONS as readonly string[]).includes(value)) {
          throw new Error(
            `Unsupported React minimum version "${value}". Expected one of: 19, 18, 17, 16.8`,
          );
        }

        values.reactMinVersion = value as ReactMinVersion;
        break;

      case 'testLocation':
        if (!(TEST_LOCATIONS as readonly string[]).includes(value)) {
          throw new Error(`Invalid test location "${value}"`);
        }

        values.testLocation = value as TestLocation;
        break;

      default:
        values[option.key] = value;
    }
  }

  return values;
}

/**
 * Reads paired positive and negative boolean flags from the raw arguments.
 *
 * Cac collapses `--flag` and `--no-flag` into a single boolean, so the raw
 * arguments are inspected to detect conflicting pairs.
 *
 * @param argv Arguments after the executable.
 * @returns Explicit boolean values.
 * @throws {Error} When both forms of one flag are present.
 */
function readBooleanOptions(argv: readonly string[]): Partial<CliOptions> {
  const presence = new Map<string, { negative: boolean; positive: boolean }>();

  for (const argument of argv) {
    if (argument === '--') {
      break;
    }

    const equalsIndex = argument.indexOf('=');
    const name = equalsIndex >= 0 ? argument.slice(0, equalsIndex) : argument;

    BOOLEAN_FLAGS.forEach((spec) => {
      if (name !== spec.positive && name !== spec.negative) {
        return;
      }

      const seen = presence.get(spec.key) ?? { negative: false, positive: false };

      if (name === spec.positive) {
        seen.positive = true;
      } else {
        seen.negative = true;
      }

      presence.set(spec.key, seen);
    });
  }

  const values: Partial<CliOptions> = {};

  BOOLEAN_FLAGS.forEach((spec) => {
    const seen = presence.get(spec.key);

    if (!seen) {
      return;
    }

    if (seen.positive && seen.negative) {
      throw new Error(`Conflicting options: ${spec.positive} and ${spec.negative}`);
    }

    values[spec.key] = seen.positive;
  });

  return values;
}

/**
 * Parses CLI arguments.
 *
 * @param argv Arguments after the executable, e.g. `process.argv.slice(2)`.
 * @returns The parsed options.
 * @throws {Error} When an option is unknown, has no value, or conflicts with
 *   another option.
 */
export function parseArgs(argv: readonly string[]): CliOptions {
  const parsed = createArgumentParser('create-js-pkg').parse(PARSER_OPTIONS, argv);

  for (const key of Object.keys(parsed.options)) {
    if (key !== '--' && !KNOWN_OPTION_KEYS.has(key)) {
      throw new Error(`Unknown argument: ${key.length > 1 ? `--${key}` : `-${key}`}`);
    }
  }

  const values = readValueOptions(argv);
  const booleans = readBooleanOptions(argv);

  if (values.reactMinVersion !== undefined && booleans.react === false) {
    throw new Error('Conflicting options: --no-react and --react-min-version');
  }

  if (values.eslintConfig !== undefined && booleans.eslint === false) {
    throw new Error('Conflicting options: --no-eslint and --eslint-config');
  }

  if (values.huskyHooks !== undefined && booleans.husky === false) {
    throw new Error('Conflicting options: --no-husky and --husky-hooks');
  }

  const positiveRunners = RUNNER_FLAGS.filter(({ key }) => booleans[key] === true);

  if (positiveRunners.length > 1) {
    throw new Error(
      `Conflicting test runners: ${positiveRunners[0]?.name} and ${positiveRunners[1]?.name}`,
    );
  }

  if (values.reactMinVersion !== undefined && booleans.react === undefined) {
    booleans.react = true;
  }

  if (values.eslintConfig !== undefined && booleans.eslint === undefined) {
    booleans.eslint = true;
  }

  if (values.huskyHooks !== undefined && booleans.husky === undefined) {
    booleans.husky = true;
  }

  const options: CliOptions = {
    ...values,
    ...booleans,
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
