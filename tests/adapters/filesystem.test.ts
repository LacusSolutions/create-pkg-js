import { describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createNodeFileSystem } from '../../src/adapters/filesystem';

describe('createNodeFileSystem', () => {
  describe('when the path does not exist', () => {
    it('reports it as missing', async () => {
      const root = await mkdtemp(join(tmpdir(), 'create-js-pkg-fs-'));

      try {
        const fileSystem = createNodeFileSystem();

        expect(await fileSystem.exists(join(root, 'missing'))).toBe(false);
      } finally {
        await rm(root, { force: true, recursive: true });
      }
    });
  });

  describe('when writing a nested file', () => {
    it('creates parents and reads the contents back', async () => {
      const root = await mkdtemp(join(tmpdir(), 'create-js-pkg-fs-'));

      try {
        const fileSystem = createNodeFileSystem();
        const target = join(root, 'src', 'index.js');

        await fileSystem.writeFile(target, 'export {};');

        expect(await fileSystem.exists(target)).toBe(true);
        expect(await fileSystem.isDirectory(target)).toBe(false);
        expect(await fileSystem.isDirectory(join(root, 'src'))).toBe(true);
        expect(await fileSystem.readFile(target)).toBe('export {};');
        expect(await fileSystem.readDirectory(join(root, 'src'))).toEqual(['index.js']);
      } finally {
        await rm(root, { force: true, recursive: true });
      }
    });
  });

  describe('when creating an empty directory', () => {
    it('lists no entries', async () => {
      const root = await mkdtemp(join(tmpdir(), 'create-js-pkg-fs-'));

      try {
        const fileSystem = createNodeFileSystem();
        const target = join(root, 'empty');

        await fileSystem.mkdir(target);

        expect(await fileSystem.isDirectory(target)).toBe(true);
        expect(await fileSystem.readDirectory(target)).toEqual([]);
      } finally {
        await rm(root, { force: true, recursive: true });
      }
    });
  });
});
