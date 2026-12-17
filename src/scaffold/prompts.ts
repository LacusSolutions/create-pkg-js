import { type CliOptions } from '../args';
import { type RuntimeInfo } from '../environment';
import { type CliIO } from '../io';
import { type Colors } from '../lib/colors';
import { type PackageRegistry } from '../lib/npm-registry';
import { type PackageManagerAgent } from '../lib/package-manager-detection';
import {
  resolvePackageManager,
  SUPPORTED_PACKAGE_MANAGERS,
  type SupportedPackageManager,
} from '../package-manager';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_LICENSE,
  DEFAULT_TEMPLATE,
  type PackageConfig,
  parseKeywords,
  resolveTargetDirectory,
  suggestedPackageName,
  validateAuthor,
  validatePackageName,
} from './config';
import {
  ESLINT_PRESET_CHOICES,
  HUSKY_HOOK_CHOICES,
  parseHuskyHooksList,
  REACT_MIN_VERSION_CHOICES,
  TEST_LOCATION_CHOICES,
  TEST_RUNNER_CONFLICT_NAMES,
  TEST_RUNNER_LABELS,
} from './features/catalog';
import { resolveTestScripts } from './features/test-runners';
import {
  type EslintPreset,
  type FeatureSelections,
  type HuskyHookPreset,
  type ReactMinVersion,
  TEST_RUNNERS,
  type TestLocation,
  type TestRunner,
} from './features/types';

export interface CollectPackageConfigOptions {
  colors: Colors;
  cwd: string;
  defaultAuthor: string;
  detectedAgent: null | PackageManagerAgent;
  io: CliIO;
  now?: () => Date;
  options: CliOptions;
  registry: PackageRegistry;
  runtime: RuntimeInfo;
}

const PACKAGE_MANAGER_CHOICES = SUPPORTED_PACKAGE_MANAGERS.map((manager) => ({
  name: manager,
  value: manager,
}));

const RUNNER_OPTION_KEYS: Readonly<Record<TestRunner, keyof CliOptions>> = {
  'bun-test': 'bunTest',
  'jest': 'jest',
  'node-test': 'nodeTest',
  'vitest': 'vitest',
};

const RUNNER_CONFLICT_ORDER: readonly TestRunner[] = ['node-test', 'bun-test', 'jest', 'vitest'];

const HUSKY_HOOK_ORDER: readonly HuskyHookPreset[] = ['commitlint', 'lint-staged', 'quality'];

type NameDecision = 'private' | 'rename';

interface ResolvedName {
  name: string;
  private: boolean;
}

/**
 * Builds a scoped example that avoids a collision with the given name.
 *
 * @param name Package name that is already published.
 * @returns A scoped alternative, e.g. `@your-scope/foo`.
 */
function scopedNameExample(name: string): string {
  return name.startsWith('@') ? '@your-scope/package-name' : `@your-scope/${name}`;
}

/**
 * Explains why a taken name is a constraint and what the alternatives are.
 *
 * Used only when the run cannot prompt, so the warning cannot become stale.
 *
 * @param name Package name that is already published.
 * @returns The warning shown before the decision prompt.
 */
function takenNameWarning(name: string): string {
  return [
    `Warning: the package name "${name}" is already taken on npm.`,
    'Using it is not forbidden; it only prevents publishing the package to npm.',
    `Scoped names such as "${scopedNameExample(name)}" avoid the collision.`,
    'If you keep the name, mark the project as private.',
  ].join('\n');
}

/**
 * Emphasizes a field name inside a question.
 *
 * Color is emphasis only: the plain text remains a complete question.
 *
 * @param colors Color palette used by the CLI.
 * @param field Field name to highlight.
 * @returns The highlighted field name.
 */
function highlight(colors: Colors, field: string): string {
  return colors.bold(colors.cyan(field));
}

/**
 * Resolves a package name, asking again when the chosen name is taken.
 *
 * @param initialName Name from a flag, if any.
 * @param suggestedName Name derived from the target directory.
 * @param options Parsed flags, including `--yes`.
 * @param io Terminal I/O used for warnings and prompts.
 * @param registry Registry queried for name availability.
 * @param colors Color palette used for the question.
 * @returns The accepted name and whether the project should be private.
 * @throws {Error} When a name is missing or invalid.
 */
async function resolveAvailablePackageName(
  initialName: string | undefined,
  suggestedName: string,
  options: CliOptions,
  io: CliIO,
  registry: PackageRegistry,
  colors: Colors,
): Promise<ResolvedName> {
  let candidate = initialName?.trim();
  let useSuggestion = initialName === undefined;

  for (;;) {
    if (!candidate) {
      if (options.yes) {
        candidate = suggestedName;
      } else {
        candidate = await io.promptText({
          default: useSuggestion && suggestedName ? suggestedName : undefined,
          message: `What's the ${highlight(colors, 'package name')}?`,
          validate: (value) => validatePackageName(value) ?? true,
        });
        useSuggestion = false;
      }
    }

    candidate = candidate.trim();

    const nameError = validatePackageName(candidate);

    if (nameError) {
      throw new Error(nameError);
    }

    const availability = await registry.checkAvailability(candidate);

    if (availability !== 'taken') {
      return { name: candidate, private: false };
    }

    if (options.yes) {
      io.warn(takenNameWarning(candidate));
      io.print(`Keeping "${candidate}" and marking the project as private.`);

      return { name: candidate, private: true };
    }

    const decision = await io.promptSelect<NameDecision>({
      choices: [
        {
          description: 'The package cannot be published to npm',
          name: `Keep "${candidate}" as private (already taken on npm)`,
          value: 'private',
        },
        {
          description: `Scoped names such as "${scopedNameExample(candidate)}" avoid the collision`,
          name: 'Try another name',
          value: 'rename',
        },
      ],
      default: 'private',
      message: 'How do you want to proceed?',
    });

    if (decision === 'private') {
      return { name: candidate, private: true };
    }

    candidate = undefined;
  }
}

/**
 * Resolves the required unit-testing category member.
 *
 * @param options Parsed flags.
 * @param packageManager Resolved package manager.
 * @param io Terminal I/O.
 * @param colors Color palette.
 * @returns The selected test runner.
 * @throws {Error} When runner flags conflict or a runner is unavailable.
 */
async function resolveTestRunner(
  options: CliOptions,
  packageManager: SupportedPackageManager,
  io: CliIO,
  colors: Colors,
): Promise<TestRunner> {
  const positive = RUNNER_CONFLICT_ORDER.filter(
    (runner) => options[RUNNER_OPTION_KEYS[runner]] === true,
  );

  if (positive.length > 1) {
    throw new Error(
      `Conflicting test runners: ${TEST_RUNNER_CONFLICT_NAMES[positive[0] as TestRunner]} and ${TEST_RUNNER_CONFLICT_NAMES[positive[1] as TestRunner]}`,
    );
  }

  if (positive.length === 1) {
    const runner = positive[0] as TestRunner;

    if (runner === 'bun-test' && packageManager !== 'bun') {
      throw new Error('Bun test requires the Bun package manager');
    }

    return runner;
  }

  const excluded = new Set(
    TEST_RUNNERS.filter((runner) => options[RUNNER_OPTION_KEYS[runner]] === false),
  );
  const available = TEST_RUNNERS.filter(
    (runner) => !excluded.has(runner) && (runner !== 'bun-test' || packageManager === 'bun'),
  );
  const defaultRunner: TestRunner = packageManager === 'bun' ? 'bun-test' : 'node-test';

  if (available.length === 0) {
    throw new Error(
      'No test runner selected: --no-node-test requires --bun-test, --vitest, or --jest',
    );
  }

  if (options.yes) {
    if (available.includes(defaultRunner)) {
      return defaultRunner;
    }

    if (
      packageManager === 'bun'
      && defaultRunner === 'bun-test'
      && available.includes('node-test')
    ) {
      return 'node-test';
    }

    if (defaultRunner === 'node-test' && excluded.has('node-test')) {
      throw new Error(
        'No test runner selected: --no-node-test requires --bun-test, --vitest, or --jest',
      );
    }

    return available[0] as TestRunner;
  }

  const fallbackDefault = available.includes(defaultRunner) ? defaultRunner : available[0];

  return io.promptSelect<TestRunner>({
    choices: available.map((runner) => ({
      name: TEST_RUNNER_LABELS[runner],
      value: runner,
    })),
    default: fallbackDefault,
    message: `Which ${highlight(colors, 'test runner')} should the project use?`,
  });
}

/**
 * Resolves where generated tests are placed.
 *
 * @param options Parsed flags.
 * @param io Terminal I/O.
 * @param colors Color palette.
 * @returns The selected test location.
 */
async function resolveTestLocation(
  options: CliOptions,
  io: CliIO,
  colors: Colors,
): Promise<TestLocation> {
  if (options.testLocation !== undefined) {
    return options.testLocation;
  }

  if (options.yes) {
    return 'tests';
  }

  return io.promptSelect<TestLocation>({
    choices: TEST_LOCATION_CHOICES,
    default: 'tests',
    message: `Where should ${highlight(colors, 'tests')} be placed?`,
  });
}

/**
 * Resolves TypeScript and React selections.
 *
 * @param options Parsed flags.
 * @param io Terminal I/O.
 * @param colors Color palette.
 * @returns TypeScript and React selections.
 */
async function resolveLanguageAndFramework(
  options: CliOptions,
  io: CliIO,
  colors: Colors,
): Promise<{
  react: boolean;
  reactMinVersion: ReactMinVersion;
  typescript: boolean;
}> {
  if (options.reactMinVersion !== undefined && options.react === false) {
    throw new Error('Conflicting options: --no-react and --react-min-version');
  }

  const typescript =
    options.typescript
    ?? (options.yes
      ? false
      : await io.promptConfirm({
          default: false,
          message: `Use ${highlight(colors, 'TypeScript')}?`,
        }));
  const react =
    options.react
    ?? (options.reactMinVersion !== undefined
      ? true
      : options.yes
        ? false
        : await io.promptConfirm({
            default: false,
            message: `Use ${highlight(colors, 'React')}?`,
          }));
  let reactMinVersion: ReactMinVersion = '19';

  if (react) {
    reactMinVersion =
      options.reactMinVersion
      ?? (options.yes
        ? '19'
        : await io.promptSelect<ReactMinVersion>({
            choices: REACT_MIN_VERSION_CHOICES,
            default: '19',
            message: `Minimum ${highlight(colors, 'React')} version?`,
          }));
  }

  return { react, reactMinVersion, typescript };
}

/**
 * Resolves ESLint selection and preset, deriving the preset from React.
 *
 * @param options Parsed flags.
 * @param react Whether React is enabled.
 * @param io Terminal I/O.
 * @param colors Color palette.
 * @returns ESLint selection.
 */
async function resolveEslint(
  options: CliOptions,
  react: boolean,
  io: CliIO,
  colors: Colors,
): Promise<{ eslint: boolean; eslintPreset: EslintPreset }> {
  if (options.eslintConfig !== undefined && options.eslint === false) {
    throw new Error('Conflicting options: --no-eslint and --eslint-config');
  }

  const eslint =
    options.eslintConfig !== undefined
      ? true
      : (options.eslint
        ?? (options.yes
          ? false
          : await io.promptConfirm({
              default: false,
              message: `Use ${highlight(colors, 'ESLint')}?`,
            })));

  if (!eslint) {
    return { eslint: false, eslintPreset: 'node' };
  }

  const derivedPreset = react ? 'react' : undefined;

  if (
    options.eslintConfig !== undefined
    && derivedPreset !== undefined
    && options.eslintConfig !== derivedPreset
  ) {
    throw new Error(`Conflicting ESLint preset "${options.eslintConfig}" with feature "react"`);
  }

  const eslintPreset =
    options.eslintConfig
    ?? derivedPreset
    ?? (options.yes
      ? 'node'
      : await io.promptSelect<EslintPreset>({
          choices: ESLINT_PRESET_CHOICES,
          default: 'node',
          message: `Which ${highlight(colors, 'ESLint')} config?`,
        }));

  return { eslintPreset, eslint: true };
}

/**
 * Resolves Husky, its hook presets, and dependent add-on features.
 *
 * @param options Parsed flags.
 * @param git Whether Git initialization is enabled.
 * @param eslint Whether a linter is available.
 * @param io Terminal I/O.
 * @param colors Color palette.
 * @returns Husky and hook add-on selections.
 */
async function resolveGitHooks(
  options: CliOptions,
  git: boolean,
  eslint: boolean,
  io: CliIO,
  colors: Colors,
): Promise<{
  commitlint: boolean;
  husky: boolean;
  huskyQuality: boolean;
  lintStaged: boolean;
}> {
  if (options.husky === false && (options.commitlint === true || options.lintStaged === true)) {
    const flag = options.commitlint === true ? '--commitlint' : '--lint-staged';

    throw new Error(`Conflicting options: --no-husky and ${flag}`);
  }

  if (options.husky === false && options.huskyHooks !== undefined) {
    throw new Error('Conflicting options: --no-husky and --husky-hooks');
  }

  const requestedHooks =
    options.huskyHooks === undefined ? undefined : parseHuskyHooksList(options.huskyHooks);

  if (options.commitlint === false && requestedHooks?.includes('commitlint')) {
    throw new Error('Conflicting options: --no-commitlint and --husky-hooks');
  }

  if (options.lintStaged === false && requestedHooks?.includes('lint-staged')) {
    throw new Error('Conflicting options: --no-lint-staged and --husky-hooks');
  }

  const implied =
    options.commitlint === true || options.lintStaged === true || requestedHooks !== undefined;
  let husky: boolean;

  if (options.husky === false) {
    husky = false;
  } else if (options.husky === true || implied) {
    husky = true;
  } else if (!git) {
    husky = false;
  } else if (options.yes) {
    husky = false;
  } else {
    husky = await io.promptConfirm({
      default: false,
      message: `Use ${highlight(colors, 'Husky')} for Git hooks?`,
    });
  }

  if (husky && !git) {
    if (options.husky === false) {
      throw new Error('Conflicting options: --husky and --no-husky');
    }

    if (requestedHooks !== undefined && options.husky !== true) {
      throw new Error('Conflicting options: --husky-hooks and --no-git');
    }

    if (options.commitlint === true) {
      throw new Error('Conflicting options: --commitlint and --no-git');
    }

    if (options.lintStaged === true) {
      throw new Error('Conflicting options: --lint-staged and --no-git');
    }

    throw new Error('Conflicting options: --husky and --no-git');
  }

  if (!husky) {
    return { commitlint: false, husky: false, huskyQuality: false, lintStaged: false };
  }

  const selected = new Set<HuskyHookPreset>(requestedHooks ?? []);

  if (options.commitlint === true) {
    selected.add('commitlint');
  }

  if (options.lintStaged === true) {
    selected.add('lint-staged');
  }

  if (requestedHooks === undefined && !options.yes) {
    const choices = HUSKY_HOOK_CHOICES.filter((choice) => choice.value !== 'lint-staged' || eslint);
    const answers = await io.promptMultiSelect<HuskyHookPreset>({
      choices,
      default: HUSKY_HOOK_ORDER.filter((hook) => selected.has(hook)).filter((hook) =>
        choices.some((choice) => choice.value === hook),
      ),
      message: `Which ${highlight(colors, 'Git hook')} scripts should be configured?`,
    });

    answers.forEach((hook) => selected.add(hook));
  }

  const ordered = HUSKY_HOOK_ORDER.filter((hook) => selected.has(hook));

  if (options.commitlint === false && ordered.includes('commitlint')) {
    throw new Error('Conflicting options: --no-commitlint and --husky-hooks');
  }

  if (options.lintStaged === false && ordered.includes('lint-staged')) {
    throw new Error('Conflicting options: --no-lint-staged and --husky-hooks');
  }

  if (!eslint && ordered.includes('lint-staged')) {
    throw new Error(
      'Git hook script "lint-staged" requires a linter feature (for example --eslint)',
    );
  }

  return {
    commitlint: ordered.includes('commitlint'),
    husky: true,
    huskyQuality: ordered.includes('quality'),
    lintStaged: ordered.includes('lint-staged'),
  };
}

/**
 * Resolves Semantic Release activation and validates its prerequisites.
 *
 * @param options Parsed flags.
 * @param git Whether Git initialization is enabled.
 * @param isPrivate Whether the package is private.
 * @param packageName Resolved package name.
 * @param io Terminal I/O.
 * @param colors Color palette.
 * @returns Whether Semantic Release is enabled.
 */
async function resolveSemanticRelease(
  options: CliOptions,
  git: boolean,
  isPrivate: boolean,
  packageName: string,
  io: CliIO,
  colors: Colors,
): Promise<boolean> {
  let enabled: boolean;

  if (options.semanticRelease === false) {
    enabled = false;
  } else if (options.semanticRelease === true) {
    enabled = true;
  } else if (!git || isPrivate) {
    enabled = false;
  } else if (options.yes) {
    enabled = false;
  } else {
    enabled = await io.promptConfirm({
      default: false,
      message: `Set up automated releases with ${highlight(colors, 'Semantic Release')}?`,
    });
  }

  if (!enabled) {
    return false;
  }

  if (!git) {
    if (options.git === false) {
      throw new Error('Conflicting options: --semantic-release and --no-git');
    }

    throw new Error('Semantic Release requires Git initialization.');
  }

  if (isPrivate) {
    throw new Error(
      `Semantic Release requires a publishable package; "${packageName}" is marked private`,
    );
  }

  return true;
}

/**
 * Collects the package configuration from flags and interactive prompts.
 *
 * @param options Parsed flags, terminal I/O, runtime, and environment inputs.
 * @returns The resolved package configuration.
 * @throws {Error} When a required value is missing or a non-interactive run
 *   cannot prompt.
 */
export async function collectPackageConfig({
  colors,
  cwd,
  defaultAuthor,
  detectedAgent,
  io,
  now = (): Date => new Date(),
  options,
  registry,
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

  const targetDirectory = resolveTargetDirectory(cwd, options.directory);
  const { name: packageName, private: isPrivate } = await resolveAvailablePackageName(
    options.name,
    suggestedPackageName(targetDirectory),
    options,
    io,
    registry,
    colors,
  );

  const languageAndFramework = await resolveLanguageAndFramework(options, io, colors);
  const { react, reactMinVersion, typescript } = languageAndFramework;
  const eslint = await resolveEslint(options, react, io, colors);
  const packageManager =
    options.packageManager
    ?? (options.yes
      ? fallbackPackageManager
      : await io.promptSelect<SupportedPackageManager>({
          choices: PACKAGE_MANAGER_CHOICES,
          default: fallbackPackageManager,
          message: `Which ${highlight(colors, 'package manager')} should the project use?`,
        }));
  const testRunner = await resolveTestRunner(options, packageManager, io, colors);
  const testLocation = await resolveTestLocation(options, io, colors);
  const git =
    options.git
    ?? (options.yes
      ? true
      : await io.promptConfirm({
          default: true,
          message: `Initialize a ${highlight(colors, 'Git repository')}?`,
        }));
  const gitHooks = await resolveGitHooks(options, git, eslint.eslint, io, colors);
  const semanticRelease = await resolveSemanticRelease(
    options,
    git,
    isPrivate,
    packageName,
    io,
    colors,
  );
  const defaultDescription = typescript ? 'A TypeScript package.' : DEFAULT_DESCRIPTION;
  const description = (
    options.description
    ?? (options.yes
      ? defaultDescription
      : await io.promptText({
          default: defaultDescription,
          message: `Provide a ${highlight(colors, 'description')} for the package.`,
        }))
  ).trim();
  const keywords =
    options.keywords !== undefined
      ? parseKeywords(options.keywords)
      : options.yes
        ? []
        : parseKeywords(
            await io.promptText({
              message: `(optional) Define ${highlight(colors, 'keywords')} for the package, separated by commas.`,
            }),
          );
  const author = (
    options.author
    ?? (options.yes
      ? defaultAuthor
      : await io.promptText({
          default: defaultAuthor,
          message: `(optional) Who is the ${highlight(colors, 'author')} of the package?`,
          validate: (value) => validateAuthor(value) ?? true,
        }))
  ).trim();
  const install =
    options.install
    ?? (options.yes
      ? true
      : await io.promptConfirm({
          default: true,
          message: `Install ${highlight(colors, 'dependencies')} now?`,
        }));

  const features: FeatureSelections = {
    commitlint: gitHooks.commitlint,
    eslint: eslint.eslint,
    eslintPreset: eslint.eslintPreset,
    husky: gitHooks.husky,
    huskyQuality: gitHooks.huskyQuality,
    lintStaged: gitHooks.lintStaged,
    react,
    reactMinVersion,
    semanticRelease,
    testLocation,
    testRunner,
    typescript,
  };
  const testCommand = resolveTestScripts(features).test;

  return {
    author,
    description,
    features,
    git,
    install,
    keywords,
    license: DEFAULT_LICENSE,
    packageManager,
    packageName,
    private: isPrivate,
    targetDirectory,
    template: DEFAULT_TEMPLATE,
    testCommand,
    year: String(now().getFullYear()),
  };
}
