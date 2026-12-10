import { describe, expect, it } from 'bun:test';
import { join } from 'node:path';

import { applyScaffoldPlan, assertTargetAvailable } from '../../src/scaffold/apply';
import { type ScaffoldPlan } from '../../src/scaffold/plan';
import { createFakeCommandRunner, createFakeFileSystem } from '../helpers/fakes';

describe('assertTargetAvailable', () => {
  describe('when the target does not exist', () => {
    it('accepts the target', async () => {
      await expect(
        assertTargetAvailable(createFakeFileSystem(), '/work/demo'),
      ).resolves.toBeUndefined();
    });
  });

  describe('when the target is an empty directory', () => {
    it('accepts the target', async () => {
      const fileSystem = createFakeFileSystem({ directories: ['/work/demo'] });

      await expect(assertTargetAvailable(fileSystem, '/work/demo')).resolves.toBeUndefined();
    });
  });

  describe('when the target is a file', () => {
    it('rejects the target', async () => {
      const fileSystem = createFakeFileSystem({ files: { '/work/demo': 'file' } });

      await expect(assertTargetAvailable(fileSystem, '/work/demo')).rejects.toThrow(
        'Target path exists and is not a directory: /work/demo',
      );
    });
  });

  describe('when the target is not empty', () => {
    it('rejects the target', async () => {
      const fileSystem = createFakeFileSystem({
        directories: ['/work/demo'],
        files: { '/work/demo/package.json': '{}' },
      });

      await expect(assertTargetAvailable(fileSystem, '/work/demo')).rejects.toThrow(
        'Target directory is not empty: /work/demo',
      );
    });
  });
});

describe('applyScaffoldPlan', () => {
  describe('when the plan has files and commands', () => {
    it('writes every file and runs every command in the target', async () => {
      const plan: ScaffoldPlan = {
        commands: [
          { args: ['init'], command: 'git', label: 'git init' },
          { args: ['install'], command: 'bun', label: 'bun install' },
        ],
        files: [
          { contents: '{}', path: 'package.json' },
          { contents: 'export {};', path: 'src/index.js' },
        ],
        targetDirectory: '/work/demo',
      };
      const fileSystem = createFakeFileSystem();
      const commandRunner = createFakeCommandRunner();

      await applyScaffoldPlan(plan, fileSystem, commandRunner);

      expect(fileSystem.directories.has('/work/demo')).toBe(true);
      expect(fileSystem.files.get(join('/work/demo', 'package.json'))).toBe('{}');
      expect(fileSystem.files.get(join('/work/demo', 'src/index.js'))).toBe('export {};');
      expect(commandRunner.calls).toEqual([
        { args: ['init'], command: 'git', cwd: '/work/demo' },
        { args: ['install'], command: 'bun', cwd: '/work/demo' },
      ]);
    });
  });
});
