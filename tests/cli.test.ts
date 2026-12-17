import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

import { HELP_TEXT } from '../src/args';
import { type CliDependencies, formatRuntime, run } from '../src/cli';
import { createNodeFileSystem } from '../src/lib/filesystem';
import { DEFAULT_TEMPLATE_ROOT, PACKAGE_JSON_PATH } from '../src/paths';
import { suggestedPackageName } from '../src/scaffold/config';
import {
  createFakeColors,
  createFakeCommandRunner,
  createFakeFileSystem,
  createFakeIO,
  createFakePackageRegistry,
} from './helpers/fakes';

const VERSIONS = { bun: '1.4.5', node: '24.13.1' };
const NOW = (): Date => new Date(2026, 11, 10);

function createDependencies(
  cwd: string,
  overrides: Partial<CliDependencies> = {},
): CliDependencies {
  return {
    colors: createFakeColors(),
    commands: createFakeCommandRunner(),
    cwd,
    env: {},
    fs: createNodeFileSystem(),
    now: NOW,
    registry: createFakePackageRegistry(),
    templateRoot: DEFAULT_TEMPLATE_ROOT,
    terminal: {
      clear: (): void => {},
      columns: (): number => 80,
    },
    versions: VERSIONS,
    ...overrides,
  };
}

async function withTempDirectory(test: (cwd: string) => Promise<void>): Promise<void> {
  const cwd = await mkdtemp(join(tmpdir(), 'create-js-pkg-cli-'));

  try {
    await test(cwd);
  } finally {
    await rm(cwd, { force: true, recursive: true });
  }
}

function plainOutput(output: string[]): string {
  return output.map((line) => stripVTControlCharacters(line)).join('\n');
}

async function readGenerated(cwd: string, path: string): Promise<string> {
  return readFile(join(cwd, path), 'utf8');
}

describe('formatRuntime', () => {
  describe('when running on Bun', () => {
    it('labels the Bun runtime', () => {
      expect(formatRuntime({ name: 'bun', version: '1.4.5' })).toBe('Bun 1.4.5');
    });
  });

  describe('when running on Node.js', () => {
    it('labels the Node.js runtime', () => {
      expect(formatRuntime({ name: 'node', version: '24.13.1' })).toBe('Node.js 24.13.1');
    });
  });
});

describe('run', () => {
  describe('when help is requested', () => {
    it('clears the terminal, then prints the heading and the usage', async () => {
      const io = createFakeIO({ isInteractive: true });
      const fs = createFakeFileSystem({
        files: { [PACKAGE_JSON_PATH]: JSON.stringify({ version: '9.9.9' }) },
      });
      let cleared = 0;

      await run(['--help'], io, {
        fs,
        terminal: {
          clear: (): void => {
            cleared += 1;
          },
          columns: () => 120,
        },
      });

      expect(cleared).toBe(1);
      expect(io.output).toHaveLength(3);
      expect(io.output[0]).toContain('v9.9.9');
      expect(io.output[0]).toContain('© ');
      expect(io.output[0]).toContain('Lacus Solutions');
      expect(io.output[0]).toContain('MIT License');
      expect(io.output[1]).toBe('');
      expect(io.output[2]).toBe(HELP_TEXT);
      expect(io.promptMessages).toEqual([]);
    });
  });

  describe('when the terminal is not interactive', () => {
    it('does not clear the terminal', async () => {
      const io = createFakeIO({ isInteractive: false });
      const fs = createFakeFileSystem({
        files: { [PACKAGE_JSON_PATH]: JSON.stringify({ version: '9.9.9' }) },
      });
      let cleared = false;

      await run(['--help'], io, {
        fs,
        terminal: {
          clear: (): void => {
            cleared = true;
          },
          columns: () => 120,
        },
      });

      expect(cleared).toBe(false);
    });
  });

  describe('when a dry run is requested', () => {
    it('prints the plan and writes nothing', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();
        const commands = createFakeCommandRunner();

        await run(
          ['demo', '--yes', '--no-install', '--no-git', '--dry-run'],
          io,
          createDependencies(cwd, { commands }),
        );

        const output = plainOutput(io.output);

        expect(output).toContain('Dry run — no files written.');
        expect(output).toContain('package.json');
        expect(output).toContain('src/index.js');
        expect(output).toContain('Commands:');
        expect(output).toContain('none');
        expect(existsSync(join(cwd, 'demo'))).toBe(false);
        expect(commands.calls).toEqual([]);
        expect(io.promptMessages).toEqual([]);
      });
    });
  });

  describe('when yes creates a project without install and git', () => {
    it('writes the template files and prints next steps', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();
        const commands = createFakeCommandRunner();

        await run(
          ['demo', '--yes', '--no-install', '--no-git'],
          io,
          createDependencies(cwd, { commands }),
        );

        const packageJson = JSON.parse(await readGenerated(cwd, 'demo/package.json'));

        expect(packageJson.name).toBe('demo');
        expect(packageJson.author).toBe('');
        expect(packageJson.keywords).toBeUndefined();
        expect(packageJson.license).toBe('MIT');
        expect(packageJson.scripts).toEqual({
          'build': 'rollup --config',
          'prepack': 'bun run build',
          'test': 'bun test',
          'test:coverage': 'bun test --coverage --coverage-reporter=text --coverage-reporter=lcov',
          'test:watch': 'bun test --watch',
        });
        expect(await readGenerated(cwd, 'demo/src/index.js')).toContain('sayHi');
        expect(await readGenerated(cwd, 'demo/LICENSE')).toContain('Copyright (c) 2026 demo');
        expect(await readGenerated(cwd, 'demo/.gitignore')).toContain('node_modules/');
        expect(await readGenerated(cwd, 'demo/README.md')).toContain('# demo');

        const output = plainOutput(io.output);

        expect(output).toContain('Created demo');
        expect(output).toContain('bun install');
        expect(output).toContain('bun run build');
        expect(output).toContain('bun run test');
        expect(commands.calls).toEqual([]);
        expect(io.promptMessages).toEqual([]);
      });
    });
  });

  describe('when the Git identity and keywords are available', () => {
    it('uses them as package metadata', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();
        const commands = createFakeCommandRunner({
          captureResults: ['Ada Lovelace', 'ada@example.com'],
        });

        await run(
          ['demo', '--yes', '--no-install', '--no-git', '--keywords', 'cli, scaffold'],
          io,
          createDependencies(cwd, { commands }),
        );

        const packageJson = JSON.parse(await readGenerated(cwd, 'demo/package.json'));

        expect(packageJson.author).toBe('Ada Lovelace <ada@example.com>');
        expect(packageJson.keywords).toEqual(['cli', 'scaffold']);
        expect(commands.captures).toEqual([
          { args: ['config', '--global', '--get', 'user.name'], command: 'git', cwd: '' },
          { args: ['config', '--global', '--get', 'user.email'], command: 'git', cwd: '' },
        ]);
      });
    });
  });

  describe('when install and git are enabled', () => {
    it('runs git init and the package manager install in the target', async () => {
      await withTempDirectory(async (cwd) => {
        const commands = createFakeCommandRunner();
        const io = createFakeIO();

        await run(['demo', '--yes'], io, createDependencies(cwd, { commands }));

        expect(commands.calls).toEqual([
          {
            args: ['init'],
            command: 'git',
            cwd: resolve(cwd, 'demo'),
          },
          {
            args: ['install'],
            command: 'bun',
            cwd: resolve(cwd, 'demo'),
          },
        ]);
      });
    });

    it('uses a requested package manager for install', async () => {
      await withTempDirectory(async (cwd) => {
        const commands = createFakeCommandRunner();
        const io = createFakeIO();

        await run(
          ['demo', '--yes', '--no-git', '--package-manager', 'npm'],
          io,
          createDependencies(cwd, { commands }),
        );

        expect(commands.calls).toEqual([
          {
            args: ['install'],
            command: 'npm',
            cwd: resolve(cwd, 'demo'),
          },
        ]);
      });
    });

    it('skips install with --no-install', async () => {
      await withTempDirectory(async (cwd) => {
        const commands = createFakeCommandRunner();
        const io = createFakeIO();

        await run(['demo', '--yes', '--no-install'], io, createDependencies(cwd, { commands }));

        expect(commands.calls).toEqual([
          {
            args: ['init'],
            command: 'git',
            cwd: resolve(cwd, 'demo'),
          },
        ]);
      });
    });
  });

  describe('when the runtime is Node.js', () => {
    it('uses node --test and the npm default', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();

        await run(
          ['demo', '--yes', '--no-install', '--no-git'],
          io,
          createDependencies(cwd, { versions: { node: '24.13.1' } }),
        );

        const packageJson = JSON.parse(await readGenerated(cwd, 'demo/package.json'));

        expect(packageJson.scripts.test).toBe('node --test');
        expect(plainOutput(io.output)).toContain('npm run test');
      });
    });
  });

  describe('when the package name is taken on npm', () => {
    it('warns and marks the generated manifest private', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();

        await run(
          ['demo', '--yes', '--no-install', '--no-git'],
          io,
          createDependencies(cwd, { registry: createFakePackageRegistry('taken') }),
        );

        const packageJson = JSON.parse(await readGenerated(cwd, 'demo/package.json'));

        expect(packageJson.private).toBe(true);
        expect(plainOutput(io.output)).toContain('already taken on npm');
      });
    });
  });

  describe('when the terminal is interactive', () => {
    it('prompts for the remaining values and applies them', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO({
          confirmAnswers: [false, false, false, true, false, false, false],
          isInteractive: true,
          selectAnswers: ['pnpm', 'node-test', 'tests'],
          textAnswers: ['demo', 'A demo package.', 'cli, scaffold', 'Ada Lovelace'],
        });
        const commands = createFakeCommandRunner();

        await run(['demo'], io, createDependencies(cwd, { commands }));

        const packageJson = JSON.parse(await readGenerated(cwd, 'demo/package.json'));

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
        expect(packageJson.description).toBe('A demo package.');
        expect(packageJson.keywords).toEqual(['cli', 'scaffold']);
        expect(packageJson.author).toBe('Ada Lovelace');
        expect(commands.calls).toEqual([
          {
            args: ['init'],
            command: 'git',
            cwd: resolve(cwd, 'demo'),
          },
        ]);
      });
    });
  });

  describe('when the target is not usable', () => {
    it('rejects a non-empty directory before writing', async () => {
      await withTempDirectory(async (cwd) => {
        const target = join(cwd, 'occupied');

        await mkdir(target);
        await writeFile(join(target, 'file.txt'), 'keep me');

        const commands = createFakeCommandRunner();
        const io = createFakeIO();

        await expect(
          run(
            ['occupied', '--yes', '--no-install', '--no-git'],
            io,
            createDependencies(cwd, { commands }),
          ),
        ).rejects.toThrow('Target directory is not empty');
        expect(await readFile(join(target, 'file.txt'), 'utf8')).toBe('keep me');
        expect(commands.calls).toEqual([]);
      });
    });

    it('rejects a file target', async () => {
      await withTempDirectory(async (cwd) => {
        await writeFile(join(cwd, 'target'), 'file');

        const io = createFakeIO();

        await expect(
          run(['target', '--yes', '--no-install', '--no-git'], io, createDependencies(cwd)),
        ).rejects.toThrow('Target path exists and is not a directory');
      });
    });
  });

  describe('when a non-interactive run cannot prompt', () => {
    it('rejects without yes', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();

        await expect(run(['demo'], io, createDependencies(cwd))).rejects.toThrow(
          'Cannot prompt in a non-interactive terminal',
        );
      });
    });
  });

  describe('when no target directory is given', () => {
    it('uses the current directory with yes', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();

        await run(['--yes', '--no-install', '--no-git'], io, createDependencies(cwd));

        const packageJson = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'));

        expect(packageJson.name).toBe(suggestedPackageName(cwd));
        expect(plainOutput(io.output)).toContain(cwd);
      });
    });

    it('rejects a non-empty current directory', async () => {
      await withTempDirectory(async (cwd) => {
        await writeFile(join(cwd, 'existing.txt'), 'keep me');

        const io = createFakeIO();

        await expect(
          run(['--yes', '--no-install', '--no-git'], io, createDependencies(cwd)),
        ).rejects.toThrow('Target directory is not empty');
        expect(io.promptMessages).toEqual([]);
      });
    });
  });

  describe('when tooling features are selected', () => {
    it('generates a TypeScript React Vitest ESLint package', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();
        const commands = createFakeCommandRunner();

        await run(
          [
            'demo',
            '--yes',
            '--no-install',
            '--no-git',
            '--typescript',
            '--react',
            '--react-min-version',
            '16.8',
            '--eslint',
            '--package-manager',
            'npm',
            '--vitest',
            '--test-location',
            'colocated',
          ],
          io,
          createDependencies(cwd, { commands }),
        );

        const packageJson = JSON.parse(await readGenerated(cwd, 'demo/package.json'));
        const output = plainOutput(io.output);

        expect(await readGenerated(cwd, 'demo/src/index.tsx')).toContain('React.ReactElement');
        expect(await readGenerated(cwd, 'demo/src/index.test.tsx')).toContain("from './index'");
        expect(JSON.parse(await readGenerated(cwd, 'demo/tsconfig.json')).compilerOptions.jsx).toBe(
          'react',
        );
        expect(await readGenerated(cwd, 'demo/eslint.config.mjs')).toContain('anyConfig.react()');
        expect(await readGenerated(cwd, 'demo/vitest.config.js')).toContain("runtime: 'classic'");
        expect(packageJson.scripts.test).toBe('vitest run');
        expect(packageJson.devDependencies.vitest).toBe('^5.1.2');
        expect(packageJson.peerDependencies.react).toContain('^16.8.0');
        expect(await readGenerated(cwd, 'demo/README.md')).toContain('## Requirements');
        expect(output).toContain('npm run type-check');
        expect(output).toContain('npm run lint');
        expect(commands.calls).toEqual([]);
      });
    });

    it('generates shared Husky hooks and a Semantic Release workflow', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();
        const commands = createFakeCommandRunner();

        await run(
          [
            'demo',
            '--yes',
            '--no-install',
            '--package-manager',
            'pnpm',
            '--husky',
            '--husky-hooks',
            'quality,commitlint',
            '--semantic-release',
          ],
          io,
          createDependencies(cwd, { commands }),
        );

        const packageJson = JSON.parse(await readGenerated(cwd, 'demo/package.json'));

        expect(packageJson.scripts.prepare).toBe('husky');
        expect(packageJson.devDependencies.husky).toBe('^9.1.7');
        expect(await readGenerated(cwd, 'demo/.husky/pre-push')).toContain('pnpm run test');
        expect(await readGenerated(cwd, 'demo/.husky/commit-msg')).toContain(
          'pnpm exec commitlint',
        );
        expect(await readGenerated(cwd, 'demo/.github/workflows/release.yml')).toContain(
          'npm install -g pnpm@11',
        );
        expect(await readGenerated(cwd, 'demo/README.md')).toContain('## Releasing');
        expect(commands.calls).toEqual([
          { args: ['init'], command: 'git', cwd: resolve(cwd, 'demo') },
        ]);
      });
    });

    it('lists feature files in dry-run without writing or spawning', async () => {
      await withTempDirectory(async (cwd) => {
        const io = createFakeIO();
        const commands = createFakeCommandRunner();

        await run(
          ['demo', '--yes', '--no-install', '--no-git', '--typescript', '--eslint', '--dry-run'],
          io,
          createDependencies(cwd, { commands }),
        );

        const output = plainOutput(io.output);

        expect(output).toContain('src/index.ts');
        expect(output).toContain('tsconfig.json');
        expect(output).toContain('eslint.config.mjs');
        expect(existsSync(join(cwd, 'demo'))).toBe(false);
        expect(commands.calls).toEqual([]);
      });
    });
  });
});
