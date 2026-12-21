import { describe, expect, it } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { createTinyGlobber } from '../../src/lib/glob';

async function withTempDirectory(test: (cwd: string) => Promise<void>): Promise<void> {
  const cwd = await mkdtemp(join(tmpdir(), 'create-js-pkg-glob-'));

  try {
    await writeFile(join(cwd, 'a.js'), '');
    await writeFile(join(cwd, 'skip.md'), '');
    await writeFile(join(cwd, '.hidden.js'), '');
    await mkdir(join(cwd, 'nested'));
    await writeFile(join(cwd, 'nested', 'b.js'), '');

    await test(cwd);
  } finally {
    await rm(cwd, { force: true, recursive: true });
  }
}

describe('createTinyGlobber', () => {
  describe('when patterns match nested files', () => {
    it('returns the relative paths without dotfiles', async () => {
      await withTempDirectory(async (cwd) => {
        const files = await createTinyGlobber().find(['**/*.js'], { cwd });

        expect(files.sort()).toEqual(['a.js', 'nested/b.js']);
      });
    });
  });

  describe('when dotfiles are requested', () => {
    it('includes entries that start with a dot', async () => {
      await withTempDirectory(async (cwd) => {
        const files = await createTinyGlobber().find(['**/*.js'], { cwd, dot: true });

        expect(files).toContain('.hidden.js');
      });
    });
  });

  describe('when patterns are ignored', () => {
    it('excludes matching paths', async () => {
      await withTempDirectory(async (cwd) => {
        const files = await createTinyGlobber().find(['**/*.js'], {
          cwd,
          ignore: ['nested/**'],
        });

        expect(files).toEqual(['a.js']);
      });
    });
  });

  describe('when absolute paths are requested', () => {
    it('returns paths rooted at the working directory', async () => {
      await withTempDirectory(async (cwd) => {
        const [file = ''] = await createTinyGlobber().find(['a.js'], { absolute: true, cwd });

        // tinyglobby returns forward slashes on Windows, so compare normalized paths.
        expect(resolve(file)).toBe(join(cwd, 'a.js'));
      });
    });
  });
});
