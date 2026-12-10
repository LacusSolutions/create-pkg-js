import { describe, expect, it } from 'bun:test';
import { join } from 'node:path';

import { createNodeFileSystem } from '../../src/adapters/filesystem';
import { DEFAULT_TEMPLATE_ROOT } from '../../src/paths';
import { loadTemplate } from '../../src/scaffold/template';
import { createFakeFileSystem } from '../helpers/fakes';

const ROOT = '/templates';

function manifest(files: object[], name = 'demo'): string {
  return JSON.stringify({ description: 'Demo template', files, name });
}

describe('loadTemplate', () => {
  describe('when the manifest and files are valid', () => {
    it('loads every file in manifest order', async () => {
      const fileSystem = createFakeFileSystem({
        files: {
          [join(ROOT, 'demo', 'template.json')]: manifest([
            { source: 'package.json.tmpl', target: 'package.json' },
            { render: false, source: 'fixed.txt', target: 'fixed.txt' },
          ]),
          [join(ROOT, 'demo', 'package.json.tmpl')]: '{"name": "{{packageName}}"}',
          [join(ROOT, 'demo', 'fixed.txt')]: '{{packageName}}',
        },
      });

      const template = await loadTemplate(ROOT, 'demo', fileSystem);

      expect(template.name).toBe('demo');
      expect(template.files).toEqual([
        {
          contents: '{"name": "{{packageName}}"}',
          render: true,
          source: 'package.json.tmpl',
          target: 'package.json',
        },
        {
          contents: '{{packageName}}',
          render: false,
          source: 'fixed.txt',
          target: 'fixed.txt',
        },
      ]);
    });

    it('loads the shipped vanilla-js template', async () => {
      const template = await loadTemplate(
        DEFAULT_TEMPLATE_ROOT,
        'vanilla-js',
        createNodeFileSystem(),
      );

      expect(template.name).toBe('vanilla-js');
      expect(template.files.map((file) => file.target)).toEqual([
        'package.json',
        'rollup.config.js',
        'src/index.js',
        'tests/index.test.js',
        'README.md',
        'LICENSE',
        '.gitignore',
      ]);
    });
  });

  describe('when the template or manifest is missing', () => {
    it('reports a missing template', async () => {
      const fileSystem = createFakeFileSystem();

      await expect(loadTemplate(ROOT, 'missing', fileSystem)).rejects.toThrow(
        'Template not found: missing',
      );
    });
  });

  describe('when the manifest is invalid', () => {
    it('rejects invalid JSON', async () => {
      const fileSystem = createFakeFileSystem({
        files: { [join(ROOT, 'demo', 'template.json')]: '{' },
      });

      await expect(loadTemplate(ROOT, 'demo', fileSystem)).rejects.toThrow(
        'Invalid template manifest',
      );
    });

    it('rejects a manifest with the wrong name', async () => {
      const fileSystem = createFakeFileSystem({
        files: {
          [join(ROOT, 'demo', 'template.json')]: manifest([], 'other'),
        },
      });

      await expect(loadTemplate(ROOT, 'demo', fileSystem)).rejects.toThrow(
        'Template manifest name "other" does not match "demo"',
      );
    });

    it('rejects a manifest with no files', async () => {
      const fileSystem = createFakeFileSystem({
        files: {
          [join(ROOT, 'demo', 'template.json')]: manifest([]),
        },
      });

      await expect(loadTemplate(ROOT, 'demo', fileSystem)).rejects.toThrow(
        'Template has no files: demo',
      );
    });
  });

  describe('when a template path is unsafe', () => {
    it('rejects an unsafe template name', async () => {
      const fileSystem = createFakeFileSystem();

      await expect(loadTemplate(ROOT, '../demo', fileSystem)).rejects.toThrow(
        'Unsafe template name: ../demo',
      );
    });

    it('rejects a source that escapes the template directory', async () => {
      const fileSystem = createFakeFileSystem({
        files: {
          [join(ROOT, 'demo', 'template.json')]: manifest([
            { source: '../secret', target: 'package.json' },
          ]),
        },
      });

      await expect(loadTemplate(ROOT, 'demo', fileSystem)).rejects.toThrow('Unsafe template path');
    });

    it('rejects a target that escapes the project directory', async () => {
      const fileSystem = createFakeFileSystem({
        files: {
          [join(ROOT, 'demo', 'template.json')]: manifest([
            { source: 'package.json.tmpl', target: '../package.json' },
          ]),
        },
      });

      await expect(loadTemplate(ROOT, 'demo', fileSystem)).rejects.toThrow('Unsafe template path');
    });
  });

  describe('when a referenced file is missing', () => {
    it('reports the missing template file', async () => {
      const fileSystem = createFakeFileSystem({
        files: {
          [join(ROOT, 'demo', 'template.json')]: manifest([
            { source: 'missing.txt', target: 'missing.txt' },
          ]),
        },
      });

      await expect(loadTemplate(ROOT, 'demo', fileSystem)).rejects.toThrow(
        'Template file not found: missing.txt',
      );
    });
  });
});
