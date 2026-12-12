import { describe, expect, it } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createCommandRunner } from '../../src/lib/commands';

async function withTempDirectory(test: (cwd: string) => Promise<void>): Promise<void> {
  const cwd = await mkdtemp(join(tmpdir(), 'create-js-pkg-commands-'));

  try {
    await test(cwd);
  } finally {
    await rm(cwd, { force: true, recursive: true });
  }
}

describe('createCommandRunner', () => {
  describe('when the command succeeds', () => {
    it('runs it in the requested directory', async () => {
      await withTempDirectory(async (cwd) => {
        const commandRunner = createCommandRunner();

        await commandRunner.run(
          process.execPath,
          ['-e', "require('node:fs').writeFileSync('ran.txt', 'ok')"],
          { cwd },
        );

        expect(await readFile(join(cwd, 'ran.txt'), 'utf8')).toBe('ok');
      });
    });
  });

  describe('when the command exits with an error code', () => {
    it('rejects with the exit code', async () => {
      await withTempDirectory(async (cwd) => {
        const commandRunner = createCommandRunner();

        await expect(
          commandRunner.run(process.execPath, ['-e', 'process.exit(3)'], { cwd }),
        ).rejects.toThrow('Command failed with exit code 3');
      });
    });
  });

  describe('when the command does not exist', () => {
    it('rejects with the command name', async () => {
      await withTempDirectory(async (cwd) => {
        const commandRunner = createCommandRunner();

        await expect(
          commandRunner.run('create-js-pkg-missing-command', [], { cwd }),
        ).rejects.toThrow('create-js-pkg-missing-command');
      });
    });
  });

  describe('when capturing the output', () => {
    it('returns what the command writes to stdout', async () => {
      await withTempDirectory(async (cwd) => {
        const commandRunner = createCommandRunner();

        const output = await commandRunner.capture(
          process.execPath,
          ['-e', "process.stdout.write('captured')"],
          { cwd },
        );

        expect(output).toBe('captured');
      });
    });

    it('rejects when the command exits with an error code', async () => {
      await withTempDirectory(async (cwd) => {
        const commandRunner = createCommandRunner();

        await expect(
          commandRunner.capture(process.execPath, ['-e', 'process.exit(4)'], { cwd }),
        ).rejects.toThrow('Command failed with exit code 4');
      });
    });
  });
});
