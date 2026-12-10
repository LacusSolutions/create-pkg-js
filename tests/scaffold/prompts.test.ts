import { describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';

import { type CliOptions } from '../../src/args';
import { type PackageConfig } from '../../src/scaffold/config';
import { collectPackageConfig } from '../../src/scaffold/prompts';
import { createFakeIO } from '../helpers/fakes';

const BUN_RUNTIME = { name: 'bun', version: '1.4.5' } as const;
const NODE_RUNTIME = { name: 'node', version: '24.13.1' } as const;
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
    license: 'MIT',
    packageManager: 'bun',
    packageName: 'demo',
    targetDirectory: resolve(CWD, 'demo'),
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
        cwd: CWD,
        detectedAgent: 'npm',
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
        runtime: BUN_RUNTIME,
      });

      expect(config).toEqual(expectedConfig({ packageManager: 'npm', testCommand: 'bun test' }));
      expect(io.promptMessages).toEqual([]);
    });

    it('derives the package name from the directory', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ directory: 'packages/demo', yes: true }),
        runtime: BUN_RUNTIME,
      });

      expect(config.packageName).toBe('demo');
      expect(config.targetDirectory).toBe(resolve(CWD, 'packages/demo'));
    });

    it('derives the target from a scoped package name', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: '@scope/pkg', yes: true }),
        runtime: BUN_RUNTIME,
      });

      expect(config.packageName).toBe('@scope/pkg');
      expect(config.targetDirectory).toBe(resolve(CWD, 'pkg'));
    });
  });

  describe('when a required value is missing', () => {
    it('rejects a non-interactive run without yes', async () => {
      const io = createFakeIO();

      await expect(
        collectPackageConfig({
          cwd: CWD,
          detectedAgent: null,
          io,
          now: NOW,
          options: createOptions({ name: 'demo' }),
          runtime: BUN_RUNTIME,
        }),
      ).rejects.toThrow('Cannot prompt in a non-interactive terminal. Pass --yes to use defaults.');
    });

    it('rejects yes without a name or directory', async () => {
      const io = createFakeIO();

      await expect(
        collectPackageConfig({
          cwd: CWD,
          detectedAgent: null,
          io,
          now: NOW,
          options: createOptions({ yes: true }),
          runtime: BUN_RUNTIME,
        }),
      ).rejects.toThrow('Package name is required. Pass --name or a target directory.');
    });
  });

  describe('when the terminal is interactive', () => {
    it('prompts in order and collects every value', async () => {
      const io = createFakeIO({
        confirmAnswers: [false, true],
        isInteractive: true,
        selectAnswers: ['pnpm'],
        textAnswers: ['demo', 'A demo package.', 'Ada Lovelace'],
      });

      const config = await collectPackageConfig({
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions(),
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages).toEqual([
        'Package name',
        'Package description',
        'Author (optional)',
        'Package manager',
        'Install dependencies?',
        'Initialize a Git repository?',
      ]);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          git: true,
          install: false,
          packageManager: 'pnpm',
        }),
      );
    });

    it('skips prompts for values provided by flags', async () => {
      const io = createFakeIO({ isInteractive: true });

      const config = await collectPackageConfig({
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          git: false,
          install: false,
          name: 'demo',
          packageManager: 'yarn',
        }),
        runtime: BUN_RUNTIME,
      });

      expect(io.promptMessages).toEqual([]);
      expect(config).toEqual(
        expectedConfig({
          author: 'Ada Lovelace',
          description: 'A demo package.',
          git: false,
          install: false,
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
          cwd: CWD,
          detectedAgent: null,
          io,
          now: NOW,
          options: createOptions(),
          runtime: BUN_RUNTIME,
        }),
      ).rejects.toThrow('lowercase');
    });
  });

  describe('when the package manager falls back', () => {
    it('uses npm and node --test on Node.js', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        cwd: CWD,
        detectedAgent: null,
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
        runtime: NODE_RUNTIME,
      });

      expect(config.packageManager).toBe('npm');
      expect(config.testCommand).toBe('node --test');
    });

    it('uses Bun when the detected agent is unsupported', async () => {
      const io = createFakeIO();

      const config = await collectPackageConfig({
        cwd: CWD,
        detectedAgent: 'deno',
        io,
        now: NOW,
        options: createOptions({ name: 'demo', yes: true }),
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
          cwd: CWD,
          detectedAgent: null,
          io,
          now: NOW,
          options: createOptions({ name: 'Bad Name', yes: true }),
          runtime: BUN_RUNTIME,
        }),
      ).rejects.toThrow('lowercase');
    });
  });
});
