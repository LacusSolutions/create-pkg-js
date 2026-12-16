import { describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';

import { type CliOptions } from '../../src/args';
import { type PackageConfig } from '../../src/scaffold/config';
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

function expectedConfig(overrides: Partial<PackageConfig> = {}): PackageConfig {
  return {
    author: '',
    description: 'A JavaScript package.',
    git: true,
    install: true,
    keywords: [],
    license: 'MIT',
    packageManager: 'bun',
    packageName: 'demo',
    private: false,
    targetDirectory: CWD,
    template: 'vanilla-js',
    testCommand: 'bun test',
    year: '2026',
    ...overrides,
  };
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

      expect(config).toEqual(expectedConfig({ packageManager: 'npm', testCommand: 'bun test' }));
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
        confirmAnswers: [false, true],
        isInteractive: true,
        selectAnswers: ['pnpm'],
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
        'Provide a *description* for the package.',
        '(optional) Define *keywords* for the package, separated by commas.',
        '(optional) Who is the *author* of the package?',
        'Which *package manager* should the project use?',
        'Install *dependencies* now?',
        'Initialize a *Git repository*?',
      ]);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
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
          git: false,
          install: false,
          keywords: 'cli, scaffold',
          name: 'demo',
          packageManager: 'yarn',
        }),
        registry: createFakePackageRegistry(),
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages).toEqual([]);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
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
        confirmAnswers: [true, true],
        isInteractive: true,
        selectAnswers: ['private', 'bun'],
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
        'Provide a *description* for the package.',
        '(optional) Define *keywords* for the package, separated by commas.',
        '(optional) Who is the *author* of the package?',
        'Which *package manager* should the project use?',
        'Install *dependencies* now?',
        'Initialize a *Git repository*?',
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
        confirmAnswers: [true, true],
        isInteractive: true,
        selectAnswers: ['rename', 'bun'],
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
        'Provide a *description* for the package.',
        '(optional) Define *keywords* for the package, separated by commas.',
        '(optional) Who is the *author* of the package?',
        'Which *package manager* should the project use?',
        'Install *dependencies* now?',
        'Initialize a *Git repository*?',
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
        confirmAnswers: [true, true],
        isInteractive: true,
        selectAnswers: ['bun'],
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
});
