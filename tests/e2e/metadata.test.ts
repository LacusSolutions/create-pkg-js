import { beforeAll, describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';

import { type CliSnapshot, runCliSnapshot } from './helpers/cli-snapshot';
import { loadTemplateSeed, type TemplateSeed } from './helpers/matrix-filesystem';

let seed: TemplateSeed;

function targetFor(caseName: string): string {
  return resolve('/work', 'metadata', caseName, 'demo');
}

function targetFromDirectory(parent: string, directory: string): string {
  return resolve('/work', 'metadata', parent, directory);
}

function packageJson(snapshot: CliSnapshot): Record<string, unknown> {
  const contents = snapshot.files.get('package.json');

  expect(contents).toBeDefined();

  return JSON.parse(contents as string) as Record<string, unknown>;
}

function file(snapshot: CliSnapshot, path: string): string {
  const contents = snapshot.files.get(path);

  expect(contents).toBeDefined();

  return contents as string;
}

beforeAll(async () => {
  seed = await loadTemplateSeed();
});

describe('package metadata variants', () => {
  describe('when a scoped package name is given', () => {
    it('uses the scoped name in the manifest, README, and license', async () => {
      const target = targetFor('scoped');
      const snapshot = await runCliSnapshot(
        [
          target,
          '--yes',
          '--no-install',
          '--no-git',
          '--name',
          '@acme/demo',
          '--author',
          'Ada Lovelace <ada@example.com>',
        ],
        target,
        seed,
      );

      expect(packageJson(snapshot)).toMatchObject({
        author: 'Ada Lovelace <ada@example.com>',
        name: '@acme/demo',
      });
      expect(file(snapshot, 'README.md')).toContain('# @acme/demo');
      expect(file(snapshot, 'README.md')).toContain("from '@acme/demo'");
      expect(file(snapshot, 'LICENSE')).toContain(
        'Copyright (c) 2026 Ada Lovelace <ada@example.com>',
      );
    });
  });

  describe('when keywords contain whitespace and duplicates', () => {
    it('trims and deduplicates the keyword list', async () => {
      const target = targetFor('keywords');
      const snapshot = await runCliSnapshot(
        [target, '--yes', '--no-install', '--no-git', '--keywords', ' cli, scaffold ,cli, ,  '],
        target,
        seed,
      );

      expect(packageJson(snapshot)).toMatchObject({
        keywords: ['cli', 'scaffold'],
      });
    });

    it('omits keywords when only separators are provided', async () => {
      const target = targetFor('empty-keywords');
      const snapshot = await runCliSnapshot(
        [target, '--yes', '--no-install', '--no-git', '--keywords', ' , , '],
        target,
        seed,
      );

      expect(packageJson(snapshot)).not.toHaveProperty('keywords');
    });
  });

  describe('when the author uses different formats', () => {
    it('writes a plain name into the manifest and license', async () => {
      const target = targetFor('author-name');
      const snapshot = await runCliSnapshot(
        [target, '--yes', '--no-install', '--no-git', '--author', 'Ada Lovelace'],
        target,
        seed,
      );

      expect(packageJson(snapshot)).toMatchObject({ author: 'Ada Lovelace' });
      expect(file(snapshot, 'LICENSE')).toContain('Copyright (c) 2026 Ada Lovelace');
    });

    it('writes a name and email into the manifest and license', async () => {
      const target = targetFor('author-email');
      const snapshot = await runCliSnapshot(
        [target, '--yes', '--no-install', '--no-git', '--author', 'Ada Lovelace <ada@example.com>'],
        target,
        seed,
      );

      expect(packageJson(snapshot)).toMatchObject({
        author: 'Ada Lovelace <ada@example.com>',
      });
      expect(file(snapshot, 'LICENSE')).toContain(
        'Copyright (c) 2026 Ada Lovelace <ada@example.com>',
      );
    });

    it('falls back to the package name when no author is given', async () => {
      const target = targetFor('author-empty');
      const snapshot = await runCliSnapshot(
        [target, '--yes', '--no-install', '--no-git'],
        target,
        seed,
      );

      expect(packageJson(snapshot)).toMatchObject({ author: '' });
      expect(file(snapshot, 'LICENSE')).toContain('Copyright (c) 2026 demo');
    });
  });

  describe('when the target directory needs name normalization', () => {
    it('derives an npm-safe name from accents and spaces', async () => {
      const target = targetFromDirectory('normalized', 'Café Bar Baz');
      const snapshot = await runCliSnapshot(
        [target, '--yes', '--no-install', '--no-git'],
        target,
        seed,
      );

      expect(packageJson(snapshot)).toMatchObject({ name: 'cafe-bar-baz' });
      expect(file(snapshot, 'README.md')).toContain('# cafe-bar-baz');
      expect(file(snapshot, 'LICENSE')).toContain('Copyright (c) 2026 cafe-bar-baz');
      expect(snapshot.output).toContain(target);
    });

    it('trims leading and trailing separators from the directory name', async () => {
      const target = targetFromDirectory('separators', '__My.Pkg__');
      const snapshot = await runCliSnapshot(
        [target, '--yes', '--no-install', '--no-git'],
        target,
        seed,
      );

      expect(packageJson(snapshot)).toMatchObject({ name: 'my.pkg' });
      expect(file(snapshot, 'README.md')).toContain('# my.pkg');
    });
  });
});
