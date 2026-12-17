import { describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';

import { type CliOptions } from '../../src/args';
import { type PackageConfig } from '../../src/scaffold/config';
import { resolveTestScripts } from '../../src/scaffold/features/test-runners';
import { createDefaultFeatures, type FeatureSelections } from '../../src/scaffold/features/types';
import { collectPackageConfig } from '../../src/scaffold/prompts';
import { createFakeColors, createFakeIO, createFakePackageRegistry } from '../helpers/fakes';

const BUN_RUNTIME = { name: 'bun', version: '1.4.5' } as const;
const NODE_RUNTIME = { name: 'node', version: '24.13.1' } as const;
const COLORS = createFakeColors();
const CWD = resolve('/work');
const NOW = (): Date => new Date(2026, 11, 10);

function createOptions(overrides: Partial<CliOptions> = {}): CliOptions {
  return { dryRun: false, help: false, yes: false, ...overrides };
}

type ExpectedOverrides = {
  features?: Partial<FeatureSelections>;
} & Omit<Partial<PackageConfig>, 'features'>;

function expectedConfig(overrides: ExpectedOverrides = {}): PackageConfig {
  const packageManager = overrides.packageManager ?? 'bun';
  const features: FeatureSelections = {
    ...createDefaultFeatures(packageManager),
    ...overrides.features,
  };
  const { features: _featureOverrides, ...rest } = overrides;

  return {
    author: '',
    description: 'A JavaScript package.',
    git: true,
    install: true,
    keywords: [],
    license: 'MIT',
    packageName: 'demo',
    private: false,
    targetDirectory: CWD,
    template: 'vanilla-js',
    testCommand: resolveTestScripts(features).test,
    year: '2026',
    ...rest,
    features,
    packageManager,
  };
}

async function collectConfig(
  options: Partial<CliOptions>,
  io = createFakeIO(),
  registry = createFakePackageRegistry(),
  runtime: typeof BUN_RUNTIME = BUN_RUNTIME,
): Promise<PackageConfig> {
  return collectPackageConfig({
    colors: COLORS,
    defaultAuthor: '',
    cwd: CWD,
    detectedAgent: null,
    io,
    now: NOW,
    options: createOptions({ name: 'demo', yes: true, ...options }),
    registry,
    runtime,
  });
}

describe('collectPackageConfig', () => {
  describe('when yes uses defaults', () => {
    it('uses flags, detected package manager, and defaults without prompting', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: 'npm',
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(config).toEqual(expectedConfig({ packageManager: 'npm', testCommand: 'node --test' }));
      expect(io.promptMessages).toEqual([]);
    });

    it('suggests a normalized name from the target directory', async () => {
      const io = createFakeIO({ isInteractive: true });

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ directory: 'foo/Bar Baz' }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages[0]).toBe("What's the *package name*?");
      expect(config.packageName).toBe('bar-baz');
      expect(config.targetDirectory).toBe(resolve(CWD, 'foo/Bar Baz'));
    });

    it('keeps the current directory when only a name is given', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: '@scope/pkg', yes: true }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(config.packageName).toBe('@scope/pkg');
      expect(config.targetDirectory).toBe(CWD);
    });
  });

  describe('when a required value is missing', () => {
    it('rejects a non-interactive run without yes', async () => {
      const io = createFakeIO();

      await expect(
        collectPackageConfig({
          colors: COLORS,
          defaultAuthor: '',
          cwd: CWD,
          detectedAgent: null,
          io,
          now: NOW,
          options: createOptions({ name: 'demo' }),
          registry: createFakePackageRegistry(),
          runtime: BUN_RUNTIME,
        }),
      ).rejects.toThrow('Cannot prompt in a non-interactive terminal. Pass --yes to use defaults.');
    });

    it('uses the directory name with yes when no name is given', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ yes: true }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages).toEqual([]);
      expect(config.packageName).toBe('work');
      expect(config.targetDirectory).toBe(CWD);
    });

    it('rejects yes when the directory yields no package name', async () => {
      const io = createFakeIO();

      await expect(
        collectPackageConfig({
          colors: COLORS,
          defaultAuthor: '',
          cwd: resolve('/work', '___'),
          detectedAgent: null,
          io,
          now: NOW,
          options: createOptions({ yes: true }),
          registry: createFakePackageRegistry(),
          runtime: BUN_RUNTIME,
        }),
      ).rejects.toThrow('Package name is required.');
    });
  });

  describe('when the terminal is interactive', () => {
    it('prompts in order and collects every value', async () => {
      const io = createFakeIO({
        confirmAnswers: [false, false, false, true, false, false, false],
        isInteractive: true,
        selectAnswers: ['pnpm', 'node-test', 'tests'],
        textAnswers: ['demo', 'A demo package.', 'cli, scaffold', 'Ada Lovelace'],
      });

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions(),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages).toEqual([
        "What's the *package name*?",
        'Use *TypeScript*?',
        'Use *React*?',
        'Use *ESLint*?',
        'Which *package manager* should the project use?',
        'Which *test runner* should the project use?',
        'Where should *tests* be placed?',
        'Initialize a *Git repository*?',
        'Use *Husky* for Git hooks?',
        'Set up automated releases with *Semantic Release*?',
        'Provide a *description* for the package.',
        '(optional) Define *keywords* for the package, separated by commas.',
        '(optional) Who is the *author* of the package?',
        'Install *dependencies* now?',
      ]);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          features: { testRunner: 'node-test' },
          git: true,
          install: false,
          keywords: ['cli', 'scaffold'],
          packageManager: 'pnpm',
        }),
      );
    });

    it('skips prompts for values provided by flags', async () => {
      const io = createFakeIO({ isInteractive: true });

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          eslint: false,
          git: false,
          install: false,
          keywords: 'cli, scaffold',
          name: 'demo',
          nodeTest: true,
          packageManager: 'yarn',
          react: false,
          testLocation: 'tests',
          typescript: false,
        }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages).toEqual([]);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          features: { testLocation: 'tests', testRunner: 'node-test' },
          git: false,
          install: false,
          keywords: ['cli', 'scaffold'],
          packageManager: 'yarn',
        }),
      );
    });

    it('rejects an invalid prompted package name', async () => {
      const io = createFakeIO({
        isInteractive: true,
        textAnswers: ['Bad Name'],
      });

      await expect(
        collectPackageConfig({
          colors: COLORS,
          defaultAuthor: '',
          cwd: CWD,
          detectedAgent: null,
          io,
          now: NOW,
          options: createOptions(),
          registry: createFakePackageRegistry(),
          runtime: BUN_RUNTIME,
        }),
      ).rejects.toThrow('lowercase');
    });
  });

  describe('when the package name is taken on npm', () => {
    it('explains the conflict in the decision prompt and keeps the name private', async () => {
      const io = createFakeIO({
        confirmAnswers: [false, false, false, true, false, true],
        isInteractive: true,
        selectAnswers: ['private', 'bun', 'bun-test', 'tests'],
        textAnswers: ['A demo package.', 'cli', 'Ada Lovelace'],
      });
      const registry = createFakePackageRegistry('taken');

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: 'react' }),
        registry,
        runtime: BUN_RUNTIME,
      });

      expect(registry.checkedNames).toEqual(['react']);
      expect(io.warnings).toEqual([]);
      expect(io.selectOptions[0]?.choices).toEqual([
        {
          description: 'The package cannot be published to npm',
          name: 'Keep "react" as private (already taken on npm)',
          value: 'private',
        },
        {
          description: 'Scoped names such as "@your-scope/react" avoid the collision',
          name: 'Try another name',
          value: 'rename',
        },
      ]);
      expect(io.promptMessages).toEqual([
        'How do you want to proceed?',
        'Use *TypeScript*?',
        'Use *React*?',
        'Use *ESLint*?',
        'Which *package manager* should the project use?',
        'Which *test runner* should the project use?',
        'Where should *tests* be placed?',
        'Initialize a *Git repository*?',
        'Use *Husky* for Git hooks?',
        'Provide a *description* for the package.',
        '(optional) Define *keywords* for the package, separated by commas.',
        '(optional) Who is the *author* of the package?',
        'Install *dependencies* now?',
      ]);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          keywords: ['cli'],
          packageName: 'react',
          private: true,
        }),
      );
    });

    it('prompts for another name when the user declines the taken one', async () => {
      const io = createFakeIO({
        confirmAnswers: [false, false, false, true, false, false, true],
        isInteractive: true,
        selectAnswers: ['rename', 'bun', 'bun-test', 'tests'],
        textAnswers: ['fresh-name', 'A demo package.', 'cli', 'Ada Lovelace'],
      });
      const registry = createFakePackageRegistry((name) =>
        name === 'react' ? 'taken' : 'available',
      );

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: 'react' }),
        registry,
        runtime: BUN_RUNTIME,
      });

      expect(registry.checkedNames).toEqual(['react', 'fresh-name']);
      expect(io.warnings).toEqual([]);
      expect(io.output.join('\n')).not.toContain('Warning: the package name');
      expect(io.promptMessages).toEqual([
        'How do you want to proceed?',
        "What's the *package name*?",
        'Use *TypeScript*?',
        'Use *React*?',
        'Use *ESLint*?',
        'Which *package manager* should the project use?',
        'Which *test runner* should the project use?',
        'Where should *tests* be placed?',
        'Initialize a *Git repository*?',
        'Use *Husky* for Git hooks?',
        'Set up automated releases with *Semantic Release*?',
        'Provide a *description* for the package.',
        '(optional) Define *keywords* for the package, separated by commas.',
        '(optional) Who is the *author* of the package?',
        'Install *dependencies* now?',
      ]);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          keywords: ['cli'],
          packageName: 'fresh-name',
        }),
      );
    });

    it('marks the project private without prompting when --yes is used', async () => {
      const io = createFakeIO();
      const registry = createFakePackageRegistry('taken');

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: 'react', yes: true }),
        registry,
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages).toEqual([]);
      expect(io.output.join('\n')).toContain('already taken on npm');
      expect(io.output.join('\n')).toContain('marking the project as private');
      expect(config).toEqual(
        expectedConfig({
          packageName: 'react',
          private: true,
        }),
      );
    });

    it('continues publicly when availability cannot be checked', async () => {
      const io = createFakeIO();
      const registry = createFakePackageRegistry('unknown');

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
        registry,
        runtime: BUN_RUNTIME,
      });

      expect(io.output.join('\n')).not.toContain('already taken on npm');
      expect(config.private).toBe(false);
    });
  });

  describe('when the package manager falls back', () => {
    it('uses npm and node --test on Node.js', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
        registry: createFakePackageRegistry(),
        runtime: NODE_RUNTIME,
      });

      expect(config.packageManager).toBe('npm');
      expect(config.testCommand).toBe('node --test');
    });

    it('uses Bun when the detected agent is unsupported', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: 'deno',
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(config.packageManager).toBe('bun');
    });
  });

  describe('when a flag value is invalid', () => {
    it('rejects an invalid package name', async () => {
      const io = createFakeIO();

      await expect(
        collectPackageConfig({
          colors: COLORS,
          defaultAuthor: '',
          cwd: CWD,
          detectedAgent: null,
          io,
          now: NOW,
          options: createOptions({ name: 'Bad Name', yes: true }),
          registry: createFakePackageRegistry(),
          runtime: BUN_RUNTIME,
        }),
      ).rejects.toThrow('lowercase');
    });
  });

  describe('when a Git identity is available', () => {
    it('offers it as the default author', async () => {
      const io = createFakeIO({
        isInteractive: true,
        textAnswers: ['demo', 'A demo package.', 'cli'],
      });

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: 'Ada Lovelace <ada@example.com>',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions(),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages).toContain('(optional) Who is the *author* of the package?');
      expect(config.author).toBe('Ada Lovelace <ada@example.com>');
    });

    it('uses it as the author with --yes', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: 'Ada Lovelace <ada@example.com>',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(config.author).toBe('Ada Lovelace <ada@example.com>');
      expect(io.promptMessages).toEqual([]);
    });
  });

  describe('when keywords are provided by flag', () => {
    it('trims and deduplicates them', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ keywords: ' cli, scaffold , cli ', name: 'demo', yes: true }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(config.keywords).toEqual(['cli', 'scaffold']);
    });
  });

  describe('when keywords are not provided', () => {
    it('uses an empty list with --yes', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(config.keywords).toEqual([]);
    });
  });

  describe('when values have surrounding whitespace', () => {
    it('trims prompted values', async () => {
      const io = createFakeIO({
        confirmAnswers: [false, false, false, true, false, false, true],
        isInteractive: true,
        selectAnswers: ['bun', 'bun-test', 'tests'],
        textAnswers: ['  demo  ', '  A demo package.  ', ' cli , scaffold ', '  Ada Lovelace  '],
      });
      const registry = createFakePackageRegistry();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions(),
        registry,
        runtime: BUN_RUNTIME,
      });

      expect(registry.checkedNames).toEqual(['demo']);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          keywords: ['cli', 'scaffold'],
        }),
      );
    });

    it('trims flag values', async () => {
      const io = createFakeIO();
      const registry = createFakePackageRegistry();

      const config = await collectPackageConfig({
        colors: COLORS,
        defaultAuthor: '',
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({
          author: '  Ada Lovelace  ',
          description: '  A demo package.  ',
          keywords: ' cli , scaffold ',
          name: '  demo  ',
          yes: true,
        }),
        registry,
        runtime: BUN_RUNTIME,
      });

      expect(registry.checkedNames).toEqual(['demo']);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          keywords: ['cli', 'scaffold'],
        }),
      );
    });
  });

  describe('when tooling flags select features', () => {
    it('enables TypeScript and derives its description default', async () => {
      const config = await collectConfig({ typescript: true });

      expect(config.description).toBe('A TypeScript package.');
      expect(config.features?.typescript).toBe(true);
    });

    it('keeps Bun test as the Bun default and Node test as the npm default', async () => {
      const bun = await collectConfig({ packageManager: 'bun' });
      const npm = await collectConfig({ packageManager: 'npm' });

      expect(bun.features?.testRunner).toBe('bun-test');
      expect(npm.features?.testRunner).toBe('node-test');
    });

    it('allows opting a Bun-managed project into Node test', async () => {
      const config = await collectConfig({ nodeTest: true, packageManager: 'bun' });

      expect(config.features?.testRunner).toBe('node-test');
      expect(config.testCommand).toBe('node --test');
    });

    it('rejects incompatible runner selections', async () => {
      await expect(collectConfig({ bunTest: true, packageManager: 'npm' })).rejects.toThrow(
        'Bun test requires the Bun package manager',
      );
      await expect(collectConfig({ nodeTest: false, packageManager: 'npm' })).rejects.toThrow(
        'No test runner selected: --no-node-test requires --bun-test, --vitest, or --jest',
      );
    });

    it('falls back to Node test with --no-bun-test on Bun', async () => {
      const config = await collectConfig({ bunTest: false, packageManager: 'bun' });

      expect(config.features?.testRunner).toBe('node-test');
    });

    it('selects the configured test runner and location', async () => {
      const config = await collectConfig({
        packageManager: 'npm',
        testLocation: 'colocated',
        typescript: true,
        vitest: true,
      });

      expect(config.features).toMatchObject({
        testLocation: 'colocated',
        testRunner: 'vitest',
        typescript: true,
      });
      expect(config.testCommand).toBe('vitest run');
    });

    it('derives the React ESLint preset and rejects an incompatible override', async () => {
      const config = await collectConfig({ eslint: true, react: true });

      expect(config.features).toMatchObject({
        eslint: true,
        eslintPreset: 'react',
        react: true,
        reactMinVersion: '19',
      });
      await expect(collectConfig({ eslintConfig: 'node', react: true })).rejects.toThrow(
        'Conflicting ESLint preset "node" with feature "react"',
      );
    });

    it('enables Husky, its hook presets, and add-on flags', async () => {
      const config = await collectConfig({
        commitlint: true,
        eslint: true,
        huskyHooks: 'quality',
        lintStaged: true,
        typescript: true,
      });

      expect(config.features).toMatchObject({
        commitlint: true,
        eslint: true,
        husky: true,
        huskyQuality: true,
        lintStaged: true,
        typescript: true,
      });
    });

    it('rejects Husky without Git and lint-staged without a linter', async () => {
      await expect(collectConfig({ git: false, husky: true })).rejects.toThrow(
        'Conflicting options: --husky and --no-git',
      );
      await expect(collectConfig({ huskyHooks: 'lint-staged' })).rejects.toThrow(
        'Git hook script "lint-staged" requires a linter feature (for example --eslint)',
      );
      await expect(collectConfig({ commitlint: true, husky: false })).rejects.toThrow(
        'Conflicting options: --no-husky and --commitlint',
      );
    });

    it('enables Semantic Release with Git and rejects private packages', async () => {
      const config = await collectConfig({ semanticRelease: true });

      expect(config.features?.semanticRelease).toBe(true);
      await expect(collectConfig({ git: false, semanticRelease: true })).rejects.toThrow(
        'Conflicting options: --semantic-release and --no-git',
      );
      await expect(
        collectConfig(
          { name: 'react', semanticRelease: true },
          createFakeIO(),
          createFakePackageRegistry('taken'),
        ),
      ).rejects.toThrow(
        'Semantic Release requires a publishable package; "react" is marked private',
      );
    });
  });

  describe('when tooling prompts run interactively', () => {
    it('asks framework, linting, runner, location, and hook questions in order', async () => {
      const io = createFakeIO({
        confirmAnswers: [true, true, true, true, true, false, false],
        isInteractive: true,
        multiSelectAnswers: [['quality']],
        selectAnswers: ['18', 'bun', 'bun-test', 'tests'],
        textAnswers: ['demo'],
      });

      const config = await collectConfig(
        { description: 'A demo package.', name: undefined, yes: false },
        io,
      );

      expect(io.promptMessages).toEqual([
        "What's the *package name*?",
        'Use *TypeScript*?',
        'Use *React*?',
        'Minimum *React* version?',
        'Use *ESLint*?',
        'Which *package manager* should the project use?',
        'Which *test runner* should the project use?',
        'Where should *tests* be placed?',
        'Initialize a *Git repository*?',
        'Use *Husky* for Git hooks?',
        'Which *Git hook* scripts should be configured?',
        'Set up automated releases with *Semantic Release*?',
        '(optional) Define *keywords* for the package, separated by commas.',
        '(optional) Who is the *author* of the package?',
        'Install *dependencies* now?',
      ]);
      expect(io.multiSelectOptions[0]?.choices.map((choice) => choice.value)).toEqual([
        'commitlint',
        'lint-staged',
        'quality',
      ]);
      expect(config.features).toMatchObject({
        commitlint: false,
        eslint: true,
        eslintPreset: 'react',
        husky: true,
        huskyQuality: true,
        lintStaged: false,
        react: true,
        reactMinVersion: '18',
        semanticRelease: false,
        typescript: true,
      });
    });

    it('omits Bun test from the runner choices for non-Bun managers', async () => {
      const io = createFakeIO({
        confirmAnswers: [false, false, false, true, false, false, true],
        isInteractive: true,
        selectAnswers: ['npm', 'node-test', 'tests'],
        textAnswers: ['demo', 'A demo package.', 'cli', 'Ada'],
      });

      await collectConfig({ name: undefined, yes: false }, io);

      const runnerPrompt = io.selectOptions[1];

      expect(runnerPrompt?.choices.map((choice) => choice.value)).toEqual([
        'node-test',
        'vitest',
        'jest',
      ]);
    });

    it('skips Husky and Semantic Release prompts when Git is declined', async () => {
      const io = createFakeIO({
        confirmAnswers: [false, false, false, false, true],
        isInteractive: true,
        selectAnswers: ['npm', 'node-test', 'tests'],
        textAnswers: ['demo', 'A demo package.', 'cli', 'Ada'],
      });

      const config = await collectConfig({ name: undefined, yes: false }, io);

      expect(io.promptMessages).not.toContain('Use *Husky* for Git hooks?');
      expect(io.promptMessages).not.toContain('Set up automated releases with *Semantic Release*?');
      expect(config.features?.husky).toBe(false);
      expect(config.features?.semanticRelease).toBe(false);
    });
  });
});
