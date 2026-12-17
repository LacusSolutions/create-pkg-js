import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createProcessEnvironment, ensureBuiltBundle, runCliProcess } from './helpers/process';
import { type PtyStep, runCliInPty } from './helpers/pty';

const ARROW_DOWN = '\x1b[B';
let workspace = '';
let gitConfigPath = '';

function env(): NodeJS.ProcessEnv {
  return createProcessEnvironment(gitConfigPath);
}

async function readText(path: string): Promise<string> {
  return readFile(path, 'utf8');
}

async function readJson(path: string): Promise<Record<string, unknown>> {
  return JSON.parse(await readText(path)) as Record<string, unknown>;
}

beforeAll(async () => {
  ensureBuiltBundle();
  workspace = await mkdtemp(join(tmpdir(), 'create-js-pkg-interactive-'));
  gitConfigPath = join(workspace, 'empty.gitconfig');
  await writeFile(gitConfigPath, '');
});

afterAll(async () => {
  if (workspace) {
    await rm(workspace, { force: true, recursive: true });
  }
});

describe.skipIf(process.platform === 'win32')('interactive CLI process', () => {
  describe('when every prompt is answered interactively on Bun', () => {
    it('composes TypeScript, React, ESLint, Vitest, Husky, and Semantic Release', async () => {
      const steps: PtyStep[] = [
        { expect: "What's the package name?", send: '\r' },
        { expect: 'Use TypeScript?', send: 'y\r' },
        { expect: 'Use React?', send: 'y\r' },
        { expect: 'Minimum React version?', send: [ARROW_DOWN, '\r'] },
        { expect: 'Use ESLint?', send: 'y\r' },
        {
          expect: 'Which package manager should the project use?',
          send: [ARROW_DOWN, ARROW_DOWN, '\r'],
        },
        { expect: 'Which test runner should the project use?', send: [ARROW_DOWN, '\r'] },
        {
          expect: 'Where should tests be placed?',
          send: [ARROW_DOWN, ARROW_DOWN, '\r'],
        },
        { expect: 'Initialize a Git repository?', send: '\r' },
        { expect: 'Use Husky for Git hooks?', send: 'y\r' },
        {
          expect: 'Which Git hook scripts should be configured?',
          send: [' ', ARROW_DOWN, ' ', ARROW_DOWN, ' ', '\r'],
        },
        { expect: 'Set up automated releases with Semantic Release?', send: 'y\r' },
        {
          expect: 'Provide a description for the package.',
          send: ['\x15', 'A React demo.', '\r'],
        },
        {
          expect: 'Define keywords for the package, separated by commas.',
          send: ['react, demo', '\r'],
        },
        {
          expect: 'Who is the author of the package?',
          send: ['Ada Lovelace <ada@example.com>', '\r'],
        },
        { expect: 'Install dependencies now?', send: 'n\r' },
      ];
      const result = await runCliInPty({
        args: ['demo'],
        cwd: workspace,
        env: env(),
        runtime: 'bun',
        steps,
        timeoutMs: 25_000,
      });

      expect(result.exitCode).toBe(0);

      const target = join(workspace, 'demo');
      const pkg = await readJson(join(target, 'package.json'));

      expect(result.plainOutput).toContain(`Created demo in ${target}`);
      expect(pkg).toMatchObject({
        'name': 'demo',
        'description': 'A React demo.',
        'keywords': ['react', 'demo'],
        'author': 'Ada Lovelace <ada@example.com>',
        'peerDependencies': { react: '^18.0.0 || ^19.0.0' },
        'scripts': {
          'build': 'rollup --config',
          'prepack': 'pnpm run build',
          'type-check': 'tsc --noEmit',
          'lint': 'eslint',
          'lint:fix': 'eslint --fix',
          'test': 'vitest run',
          'test:watch': 'vitest',
          'test:coverage': 'vitest run --coverage',
          'prepare': 'husky',
          'release': 'semantic-release',
        },
        'lint-staged': {
          '*.md': ['eslint --fix'],
          '*.{js,cjs,mjs,jsx,ts,mts,tsx}': ['eslint --fix'],
        },
        'devDependencies': {
          '@types/react': '^18.3.33',
          '@types/react-dom': '^18.3.7',
          'react': '^18.0.0',
          'react-dom': '^18.0.0',
          'vitest': '^5.1.2',
        },
      });
      expect(await readText(join(target, 'src/index.tsx'))).toContain('useMemo');
      expect(await readText(join(target, 'src/__tests__/index.test.tsx'))).toContain(
        "from 'vitest'",
      );
      expect(JSON.parse(await readText(join(target, 'tsconfig.json')))).toMatchObject({
        compilerOptions: { jsx: 'react-jsx' },
      });
      expect(await readText(join(target, 'eslint.config.mjs'))).toContain('anyConfig.react({');
      expect(await readText(join(target, 'vitest.config.js'))).toContain("runtime: 'automatic'");
      expect(await readText(join(target, '.husky/pre-commit'))).toBe('pnpm exec lint-staged\n');
      expect(await readText(join(target, '.husky/commit-msg'))).toBe(
        'pnpm exec commitlint --edit "$1"\n',
      );
      expect(await readText(join(target, '.husky/pre-push'))).toBe(
        'pnpm run type-check\npnpm run lint\npnpm run test\n',
      );
      expect(await readText(join(target, '.commitlintrc'))).toContain(
        '@commitlint/config-conventional',
      );
      expect(await readText(join(target, '.github/workflows/release.yml'))).toContain(
        'npm install -g pnpm@11',
      );
      expect(await readText(join(target, '.github/workflows/release.yml'))).toContain('HUSKY: 0');
      expect(existsSync(join(target, '.git'))).toBe(true);
    }, 40_000);
  });

  describe('when flags pre-answer part of the flow on Node.js', () => {
    it('prompts only for the remaining choices and applies them', async () => {
      const steps: PtyStep[] = [
        { expect: "What's the package name?", send: '\r' },
        { expect: 'Use ESLint?', send: 'y\r' },
        { expect: 'Which ESLint config?', send: [ARROW_DOWN, '\r'] },
        {
          expect: 'Which package manager should the project use?',
          send: [ARROW_DOWN, ARROW_DOWN, '\r'],
        },
        {
          expect: 'Which test runner should the project use?',
          send: [ARROW_DOWN, ARROW_DOWN, '\r'],
        },
        { expect: 'Where should tests be placed?', send: [ARROW_DOWN, '\r'] },
        { expect: 'Provide a description for the package.', send: '\r' },
        {
          expect: 'Define keywords for the package, separated by commas.',
          send: ['cli', '\r'],
        },
        { expect: 'Who is the author of the package?', send: ['Grace Hopper', '\r'] },
      ];
      const result = await runCliInPty({
        args: ['node-demo', '--no-install', '--no-git', '--typescript', '--no-react'],
        cwd: workspace,
        env: env(),
        runtime: 'node',
        steps,
        timeoutMs: 25_000,
      });

      expect(result.exitCode).toBe(0);
      expect(result.plainOutput).toMatch(/Runtime:\s+Node\.js /);

      const target = join(workspace, 'node-demo');
      const pkg = await readJson(join(target, 'package.json'));

      expect(pkg).toMatchObject({
        name: 'node-demo',
        description: 'A TypeScript package.',
        keywords: ['cli'],
        author: 'Grace Hopper',
        scripts: {
          'prepack': 'yarn run build',
          'type-check': 'tsc --noEmit',
          'lint': 'eslint',
          'lint:fix': 'eslint --fix',
          'test': 'node --experimental-vm-modules node_modules/jest/bin/jest.js',
        },
      });
      expect(await readText(join(target, 'src/index.ts'))).toContain('sayHi');
      expect(await readText(join(target, 'src/index.test.ts'))).toContain("from '@jest/globals'");
      expect(await readText(join(target, 'eslint.config.mjs'))).toContain('anyConfig.browser({');
      expect(await readText(join(target, 'jest.config.js'))).toContain("testEnvironment: 'node'");
      expect(existsSync(join(target, '.git'))).toBe(false);
      expect(existsSync(join(target, '.husky'))).toBe(false);
      expect(existsSync(join(target, '.releaserc'))).toBe(false);
      expect(result.plainOutput).toContain('yarn install');
    }, 40_000);
  });

  describe('when the prompted package name is taken on npm', () => {
    it('asks for another name and retries until one is available', async () => {
      const steps: PtyStep[] = [
        { expect: "What's the package name?", send: '\r' },
        { expect: 'How do you want to proceed?', send: [ARROW_DOWN, '\r'] },
        { expect: "What's the package name?", send: ['renamed-name', '\r'] },
      ];
      const result = await runCliInPty({
        args: [
          'taken-name',
          '--no-install',
          '--no-git',
          '--package-manager',
          'npm',
          '--typescript',
          '--no-react',
          '--no-eslint',
          '--node-test',
          '--test-location',
          'tests',
          '--description',
          'Taken test',
          '--keywords',
          'demo',
          '--author',
          'Demo Author',
        ],
        cwd: workspace,
        env: env(),
        runtime: 'bun',
        steps,
        timeoutMs: 25_000,
      });

      expect(result.exitCode).toBe(0);

      const target = join(workspace, 'taken-name');
      const pkg = await readJson(join(target, 'package.json'));

      expect(result.plainOutput).toContain('already taken on npm');
      expect(result.plainOutput).toContain(`Created renamed-name in ${target}`);
      expect(pkg).toMatchObject({
        name: 'renamed-name',
        description: 'Taken test',
        keywords: ['demo'],
        author: 'Demo Author',
        scripts: {
          test: 'node --import tsx --test tests/index.test.ts',
        },
      });
      expect(pkg.private).toBeUndefined();
      expect(await readText(join(target, 'src/index.ts'))).toContain('sayHi');
      expect(await readText(join(target, 'tests/index.test.ts'))).toContain("from '../src/index'");
    }, 40_000);
  });

  describe('when the interactive flow is run without a terminal', () => {
    it('rejects non-interactive input instead of hanging', async () => {
      const result = await runCliProcess({
        args: ['pipe-demo'],
        cwd: workspace,
        env: env(),
        runtime: 'bun',
      });

      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain('Cannot prompt in a non-interactive terminal');
    }, 20_000);
  });
});
