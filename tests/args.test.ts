import { describe, expect, it } from 'bun:test';

import { parseArgs } from '../src/args';

describe('parseArgs', () => {
  describe('when no argument is given', () => {
    it('returns the defaults', () => {
      expect(parseArgs([])).toEqual({ dryRun: false, help: false, yes: false });
    });
  });

  describe('when help is requested', () => {
    it('accepts the long flag', () => {
      expect(parseArgs(['--help'])).toEqual({ dryRun: false, help: true, yes: false });
    });

    it('accepts the short flag', () => {
      expect(parseArgs(['-h'])).toEqual({ dryRun: false, help: true, yes: false });
    });
  });

  describe('when a target directory is given', () => {
    it('captures the positional argument', () => {
      expect(parseArgs(['my-package'])).toEqual({
        directory: 'my-package',
        dryRun: false,
        help: false,
        yes: false,
      });
    });
  });

  describe('when value options are given', () => {
    it('captures the package name', () => {
      expect(parseArgs(['--name', 'Ada'])).toEqual({
        dryRun: false,
        help: false,
        name: 'Ada',
        yes: false,
      });
    });

    it('captures the short package name', () => {
      expect(parseArgs(['-n', 'Ada'])).toEqual({
        dryRun: false,
        help: false,
        name: 'Ada',
        yes: false,
      });
    });

    it('accepts the inline equals syntax for long options', () => {
      expect(parseArgs(['--name=Katherine'])).toEqual({
        dryRun: false,
        help: false,
        name: 'Katherine',
        yes: false,
      });
    });

    it('accepts the inline equals syntax for short options', () => {
      expect(parseArgs(['-n=Grace'])).toEqual({
        dryRun: false,
        help: false,
        name: 'Grace',
        yes: false,
      });
    });

    it('captures the description, author, and package manager', () => {
      expect(
        parseArgs([
          '--description',
          'A demo package.',
          '--author',
          'Ada Lovelace',
          '--package-manager',
          'pnpm',
        ]),
      ).toEqual({
        author: 'Ada Lovelace',
        description: 'A demo package.',
        dryRun: false,
        help: false,
        packageManager: 'pnpm',
        yes: false,
      });
    });

    it('captures the keywords', () => {
      expect(parseArgs(['--keywords', 'cli, scaffold'])).toEqual({
        dryRun: false,
        help: false,
        keywords: 'cli, scaffold',
        yes: false,
      });
    });

    it('captures the short keywords option', () => {
      expect(parseArgs(['-k=cli,scaffold'])).toEqual({
        dryRun: false,
        help: false,
        keywords: 'cli,scaffold',
        yes: false,
      });
    });

    it('captures a scoped package name and a directory together', () => {
      expect(parseArgs(['packages/demo', '--name', '@scope/demo'])).toEqual({
        directory: 'packages/demo',
        dryRun: false,
        help: false,
        name: '@scope/demo',
        yes: false,
      });
    });
  });

  describe('when boolean flags are given', () => {
    it('enables yes and dry-run and disables install and git', () => {
      expect(parseArgs(['--yes', '--dry-run', '--no-install', '--no-git'])).toEqual({
        dryRun: true,
        git: false,
        help: false,
        install: false,
        yes: true,
      });
    });

    it('accepts the short yes flag', () => {
      expect(parseArgs(['-y'])).toEqual({ dryRun: false, help: false, yes: true });
    });
  });

  describe('when a value option has no value', () => {
    it.each([
      ['--name'],
      ['-n'],
      ['--description'],
      ['--keywords'],
      ['-k'],
      ['--author'],
      ['--package-manager'],
    ] as const)('rejects %s without a value', (option) => {
      expect(() => parseArgs([option])).toThrow(`Missing value for ${option}`);
    });

    it('rejects another option as the value', () => {
      expect(() => parseArgs(['--name', '--help'])).toThrow('Missing value for --name');
    });

    it('rejects an empty inline value', () => {
      expect(() => parseArgs(['--name='])).toThrow('Missing value for --name');
    });
  });

  describe('when the package manager is unsupported', () => {
    it('names the supported managers', () => {
      expect(() => parseArgs(['--package-manager', 'deno'])).toThrow(
        'Unsupported package manager: deno. Use bun, npm, pnpm, or yarn.',
      );
    });
  });

  describe('when more than one target directory is given', () => {
    it('rejects the second positional argument', () => {
      expect(() => parseArgs(['one', 'two'])).toThrow('Only one target directory is allowed');
    });
  });

  describe('when options precede the target directory', () => {
    it('keeps the positional target after dashed boolean flags', () => {
      expect(parseArgs(['--node-test', '--semantic-release', '--dry-run', 'demo'])).toMatchObject({
        directory: 'demo',
        dryRun: true,
        nodeTest: true,
        semanticRelease: true,
      });
    });
  });

  describe('when an unknown argument is given', () => {
    it('throws an error naming the argument', () => {
      expect(() => parseArgs(['--verbose'])).toThrow('Unknown argument: --verbose');
    });

    it('rejects an unknown positional-looking flag', () => {
      expect(() => parseArgs(['-x'])).toThrow('Unknown argument: -x');
    });
  });

  describe('when tooling flags are given', () => {
    it('captures positive and negative feature flags', () => {
      expect(
        parseArgs([
          '--typescript',
          '--react',
          '--react-min-version',
          '18',
          '--eslint',
          '--eslint-config',
          'browser',
          '--husky',
          '--husky-hooks',
          'quality,commitlint',
          '--semantic-release',
          '--vitest',
          '--test-location',
          'colocated',
        ]),
      ).toEqual({
        dryRun: false,
        eslint: true,
        eslintConfig: 'browser',
        help: false,
        husky: true,
        huskyHooks: 'quality,commitlint',
        react: true,
        reactMinVersion: '18',
        semanticRelease: true,
        testLocation: 'colocated',
        typescript: true,
        vitest: true,
        yes: false,
      });
    });

    it('captures explicit negative flags', () => {
      expect(
        parseArgs([
          '--no-typescript',
          '--no-react',
          '--no-eslint',
          '--no-husky',
          '--no-semantic-release',
          '--no-node-test',
          '--no-bun-test',
          '--no-vitest',
          '--no-jest',
        ]),
      ).toEqual({
        bunTest: false,
        dryRun: false,
        eslint: false,
        help: false,
        husky: false,
        jest: false,
        nodeTest: false,
        react: false,
        semanticRelease: false,
        typescript: false,
        vitest: false,
        yes: false,
      });
    });

    it('implies feature enablement from value flags', () => {
      expect(parseArgs(['--react-min-version=16.8', '--eslint-config', 'react'])).toEqual({
        dryRun: false,
        eslint: true,
        eslintConfig: 'react',
        help: false,
        react: true,
        reactMinVersion: '16.8',
        yes: false,
      });
    });

    it('parses the independent hook add-on flags', () => {
      expect(parseArgs(['--commitlint', '--lint-staged'])).toEqual({
        commitlint: true,
        dryRun: false,
        help: false,
        lintStaged: true,
        yes: false,
      });
    });
  });

  describe('when tooling flags conflict or have invalid values', () => {
    it.each([
      [
        ['--typescript', '--no-typescript'],
        'Conflicting options: --typescript and --no-typescript',
      ],
      [['--react', '--no-react'], 'Conflicting options: --react and --no-react'],
      [
        ['--no-react', '--react-min-version', '18'],
        'Conflicting options: --no-react and --react-min-version',
      ],
      [['--eslint', '--no-eslint'], 'Conflicting options: --eslint and --no-eslint'],
      [
        ['--no-eslint', '--eslint-config', 'node'],
        'Conflicting options: --no-eslint and --eslint-config',
      ],
      [['--husky', '--no-husky'], 'Conflicting options: --husky and --no-husky'],
      [
        ['--no-husky', '--husky-hooks', 'quality'],
        'Conflicting options: --no-husky and --husky-hooks',
      ],
      [
        ['--semantic-release', '--no-semantic-release'],
        'Conflicting options: --semantic-release and --no-semantic-release',
      ],
      [['--node-test', '--vitest'], 'Conflicting test runners: Node test and Vitest'],
      [['--jest', '--vitest'], 'Conflicting test runners: Jest and Vitest'],
    ] as const)('rejects %s', (argv, message) => {
      expect(() => parseArgs(argv)).toThrow(message);
    });

    it('rejects unsupported React minimum versions', () => {
      expect(() => parseArgs(['--react-min-version', '20'])).toThrow(
        'Unsupported React minimum version "20". Expected one of: 19, 18, 17, 16.8',
      );
    });

    it('rejects unsupported ESLint presets', () => {
      expect(() => parseArgs(['--eslint-config', 'airbnb'])).toThrow(
        'Unsupported ESLint config "airbnb". Expected one of: node, browser, sharedNodeAndBrowser, react, vue, next',
      );
    });

    it('rejects invalid test locations', () => {
      expect(() => parseArgs(['--test-location', 'elsewhere'])).toThrow(
        'Invalid test location "elsewhere"',
      );
    });

    it('rejects unsupported Husky hook scripts', () => {
      expect(() => parseArgs(['--husky-hooks', 'pre-commit'])).toThrow(
        'Unsupported Husky hook script "pre-commit". Expected one of: lint-staged, commitlint, quality',
      );
    });

    it('rejects missing values for new value flags', () => {
      expect(() => parseArgs(['--react-min-version'])).toThrow(
        'Missing value for --react-min-version',
      );
      expect(() => parseArgs(['--eslint-config'])).toThrow('Missing value for --eslint-config');
      expect(() => parseArgs(['--test-location'])).toThrow('Missing value for --test-location');
      expect(() => parseArgs(['--husky-hooks'])).toThrow('Missing value for --husky-hooks');
    });
  });
});
