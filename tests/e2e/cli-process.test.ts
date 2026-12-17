import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

import { SUPPORTED_PACKAGE_MANAGERS } from '../../src/package-manager';
import {
  createProcessEnvironment,
  ensureBuiltBundle,
  runCliProcess,
  type RuntimeKind,
} from './helpers/process';

const RUNTIMES: RuntimeKind[] = ['node', 'bun'];
let workspace = '';
let gitConfigPath = '';

function plain(text: string): string {
  return stripVTControlCharacters(text);
}

function env(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return createProcessEnvironment(gitConfigPath, overrides);
}

async function readText(path: string): Promise<string> {
  return readFile(path, 'utf8');
}

async function readJson(path: string): Promise<Record<string, unknown>> {
  return JSON.parse(await readText(path)) as Record<string, unknown>;
}

beforeAll(
  async () => {
    ensureBuiltBundle();
    workspace = await mkdtemp(join(tmpdir(), 'create-js-pkg-process-'));
    gitConfigPath = join(workspace, 'empty.gitconfig');
    await writeFile(gitConfigPath, '');
  },
  { timeout: 30_000 },
);

afterAll(
  async () => {
    if (workspace) {
      await rm(workspace, { force: true, recursive: true });
    }
  },
  { timeout: 30_000 },
);

describe('built CLI process', () => {
  RUNTIMES.forEach((runtime) => {
    describe(`when executed on ${runtime}`, () => {
      it('prints the help text', async () => {
        const result = await runCliProcess({
          args: ['--help'],
          cwd: workspace,
          env: env(),
          runtime,
        });

        expect(result.exitCode).toBe(0);
        expect(plain(result.stdout)).toContain('Usage: create-js-pkg [directory] [options]');
      }, 20_000);

      it('scaffolds a rich feature combination with real Git initialization', async () => {
        const targetName = `rich-${runtime}`;
        const target = join(workspace, targetName);
        const result = await runCliProcess({
          args: [
            targetName,
            '--yes',
            '--no-install',
            '--typescript',
            '--react',
            '--react-min-version',
            '16.8',
            '--eslint',
            '--package-manager',
            'pnpm',
            '--jest',
            '--test-location',
            'src-tests',
            '--husky-hooks',
            'commitlint,lint-staged,quality',
            '--semantic-release',
          ],
          cwd: workspace,
          env: env(),
          runtime,
          timeoutMs: 25_000,
        });

        expect(result.exitCode).toBe(0);
        expect(plain(result.stdout)).toContain(`Created ${targetName} in ${target}`);
        expect(existsSync(join(target, '.git'))).toBe(true);

        const pkg = await readJson(join(target, 'package.json'));

        expect(pkg).toMatchObject({
          'name': targetName,
          'description': 'A TypeScript package.',
          'peerDependencies': { react: '^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0' },
          'scripts': {
            'build': 'rollup --config',
            'type-check': 'tsc --noEmit',
            'lint': 'eslint',
            'lint:fix': 'eslint --fix',
            'test': 'node --experimental-vm-modules node_modules/jest/bin/jest.js',
            'prepare': 'husky',
            'release': 'semantic-release',
          },
          'lint-staged': {
            '*.md': ['eslint --fix'],
            '*.{js,cjs,mjs,jsx,ts,mts,tsx}': ['eslint --fix'],
          },
        });
        expect(await readText(join(target, 'src/index.tsx'))).toContain('React.ReactElement');
        expect(await readText(join(target, 'src/__tests__/index.test.tsx'))).toContain(
          "from '@jest/globals'",
        );
        expect(JSON.parse(await readText(join(target, 'tsconfig.json')))).toMatchObject({
          compilerOptions: { jsx: 'react' },
        });
        expect(await readText(join(target, 'eslint.config.mjs'))).toContain('anyConfig.react({');
        expect(await readText(join(target, 'jest.config.js'))).toContain(
          "testEnvironment: 'jsdom'",
        );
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
        expect(await readText(join(target, 'README.md'))).toContain('## Releasing');
      }, 35_000);

      it('derives the default package manager and test runner from the runtime', async () => {
        const targetName = `defaults-${runtime}`;
        const target = join(workspace, targetName);
        const result = await runCliProcess({
          args: [targetName, '--yes', '--no-install', '--no-git'],
          cwd: workspace,
          env: env(),
          runtime,
        });

        expect(result.exitCode).toBe(0);

        const pkg = await readJson(join(target, 'package.json'));

        if (runtime === 'bun') {
          expect(pkg.scripts).toMatchObject({
            prepack: 'bun run build',
            test: 'bun test',
          });
          expect(plain(result.stdout)).toMatch(/Runtime:\s+Bun \d/);
          expect(plain(result.stdout)).toContain('Package manager:  bun');
        } else {
          expect(pkg.scripts).toMatchObject({
            prepack: 'npm run build',
            test: 'node --test',
          });
          expect(plain(result.stdout)).toMatch(/Runtime:\s+Node\.js /);
          expect(plain(result.stdout)).toContain('Package manager:  npm');
        }
      }, 20_000);
    });
  });

  describe('when the CLI is launched through bunx on Node.js', () => {
    it('relaunches itself with Bun', async () => {
      const result = await runCliProcess({
        args: ['relaunch-demo', '--yes', '--no-install', '--no-git', '--dry-run'],
        cwd: workspace,
        env: env({ npm_config_user_agent: 'bun/1.4.5 npm/? node/v26.15.0' }),
        runtime: 'node',
      });

      expect(result.exitCode).toBe(0);
      expect(plain(result.stdout)).toMatch(/Runtime:\s+Bun \d/);
      expect(plain(result.stdout)).toContain('Dry run — no files written.');
    }, 20_000);
  });

  describe('when the dry-run flag is used', () => {
    it('prints the full plan without writing files or running Git', async () => {
      const targetName = 'dry-run-demo';
      const target = join(workspace, targetName);
      const result = await runCliProcess({
        args: [
          targetName,
          '--yes',
          '--no-install',
          '--typescript',
          '--eslint',
          '--package-manager',
          'yarn',
          '--vitest',
          '--dry-run',
        ],
        cwd: workspace,
        env: env(),
      });
      const output = plain(result.stdout);

      expect(result.exitCode).toBe(0);
      expect(output).toContain('Dry run — no files written.');
      expect(output).toContain('tsconfig.json');
      expect(output).toContain('eslint.config.mjs');
      expect(output).toContain('vitest.config.js');
      expect(output).toContain('git init');
      expect(output).not.toContain('yarn install');
      expect(existsSync(target)).toBe(false);
    }, 20_000);
  });

  describe('when the invocation is invalid', () => {
    it('rejects conflicting flags before writing', async () => {
      const result = await runCliProcess({
        args: ['conflict-demo', '--yes', '--react', '--no-react'],
        cwd: workspace,
        env: env(),
      });

      expect(result.exitCode).toBe(1);
      expect(plain(result.stderr)).toContain(
        'create-js-pkg: Conflicting options: --react and --no-react',
      );
      expect(existsSync(join(workspace, 'conflict-demo'))).toBe(false);
    }, 20_000);

    it('rejects a non-interactive run without --yes', async () => {
      const result = await runCliProcess({
        args: ['no-yes-demo'],
        cwd: workspace,
        env: env(),
      });

      expect(result.exitCode).toBe(1);
      expect(plain(result.stderr)).toContain(
        'create-js-pkg: Cannot prompt in a non-interactive terminal. Pass --yes to use defaults.',
      );
      expect(existsSync(join(workspace, 'no-yes-demo'))).toBe(false);
    }, 20_000);

    it('rejects Bun test outside Bun', async () => {
      const result = await runCliProcess({
        args: [
          'bun-test-npm',
          '--yes',
          '--no-install',
          '--no-git',
          '--package-manager',
          'npm',
          '--bun-test',
        ],
        cwd: workspace,
        env: env(),
      });

      expect(result.exitCode).toBe(1);
      expect(plain(result.stderr)).toContain(
        'create-js-pkg: Bun test requires the Bun package manager',
      );
      expect(existsSync(join(workspace, 'bun-test-npm'))).toBe(false);
    }, 20_000);

    it('rejects lint-staged without ESLint', async () => {
      const result = await runCliProcess({
        args: ['lint-staged-no-eslint', '--yes', '--no-install', '--lint-staged'],
        cwd: workspace,
        env: env(),
      });

      expect(result.exitCode).toBe(1);
      expect(plain(result.stderr)).toContain(
        'create-js-pkg: Git hook script "lint-staged" requires a linter feature (for example --eslint)',
      );
      expect(existsSync(join(workspace, 'lint-staged-no-eslint'))).toBe(false);
    }, 20_000);

    it('rejects Semantic Release for a package name taken on npm', async () => {
      const result = await runCliProcess({
        args: ['taken-name', '--yes', '--no-install', '--semantic-release'],
        cwd: workspace,
        env: env(),
      });

      expect(result.exitCode).toBe(1);
      expect(plain(result.stderr)).toContain(
        'create-js-pkg: Semantic Release requires a publishable package; "taken-name" is marked private',
      );
      expect(existsSync(join(workspace, 'taken-name'))).toBe(false);
    }, 20_000);
  });

  describe.skipIf(process.platform === 'win32')('when dependencies are installed', () => {
    it('runs the selected package manager install in the generated project', async () => {
      const shimDirectory = join(workspace, 'package-manager-shims');
      const shimSource = [
        '#!/usr/bin/env node',
        "const { appendFileSync } = require('node:fs');",
        "const { basename } = require('node:path');",
        'appendFileSync(',
        '  process.env.FAKE_PM_LOG,',
        '  JSON.stringify({',
        '    args: process.argv.slice(2),',
        '    command: basename(process.argv[1]),',
        '    cwd: process.cwd(),',
        "  }) + '\\n',",
        ');',
        '',
      ].join('\n');

      await mkdir(shimDirectory, { recursive: true });

      for (const packageManager of SUPPORTED_PACKAGE_MANAGERS) {
        const shimPath = join(shimDirectory, packageManager);

        await writeFile(shimPath, shimSource);
        await chmod(shimPath, 0o755);
      }

      for (const packageManager of SUPPORTED_PACKAGE_MANAGERS) {
        const targetName = `install-${packageManager}`;
        const target = join(workspace, targetName);
        const logPath = join(workspace, `${targetName}.log`);
        const installEnv = env({
          FAKE_PM_LOG: logPath,
          PATH: `${shimDirectory}${delimiter}${process.env.PATH ?? ''}`,
        });
        const result = await runCliProcess({
          args: [targetName, '--yes', '--no-git', '--package-manager', packageManager],
          cwd: workspace,
          env: installEnv,
          runtime: 'node',
          timeoutMs: 20_000,
        });

        expect(result.exitCode).toBe(0);

        const calls = (await readText(logPath))
          .trim()
          .split('\n')
          .map((line) => JSON.parse(line) as Record<string, unknown>);

        expect(calls).toEqual([
          {
            args: ['install'],
            command: packageManager,
            cwd: target,
          },
        ]);
        expect(plain(result.stdout)).not.toContain(`  ${packageManager} install`);
        expect(await readJson(join(target, 'package.json'))).toMatchObject({
          scripts: { prepack: `${packageManager} run build` },
        });
      }
    }, 45_000);
  });
});
