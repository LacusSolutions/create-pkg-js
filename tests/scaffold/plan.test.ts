import { describe, expect, it } from 'bun:test';

import { type PackageConfig } from '../../src/scaffold/config';
import { buildScaffoldPlan, formatScaffoldPlan } from '../../src/scaffold/plan';
import { type LoadedTemplate } from '../../src/scaffold/template';

function createConfig(overrides: Partial<PackageConfig> = {}): PackageConfig {
  return {
    author: 'Ada Lovelace',
    description: 'A demo package.',
    git: true,
    install: true,
    keywords: [],
    license: 'MIT',
    packageManager: 'bun',
    packageName: 'demo',
    private: false,
    targetDirectory: '/work/demo',
    template: 'fixture',
    testCommand: 'bun test',
    year: '2026',
    ...overrides,
  };
}

function createTemplate(overrides: Partial<LoadedTemplate> = {}): LoadedTemplate {
  return {
    description: 'Fixture template',
    files: [
      {
        contents: '{"name": {{json:packageName}}, "test": {{json:testCommand}}}',
        render: true,
        source: 'package.json.tmpl',
        target: 'package.json',
      },
      {
        contents: 'Copyright {{year}} {{copyrightHolder}}',
        render: true,
        source: 'LICENSE.tmpl',
        target: 'LICENSE',
      },
      {
        contents: '{{packageName}}',
        render: false,
        source: 'raw.txt',
        target: 'raw.txt',
      },
    ],
    name: 'fixture',
    ...overrides,
  };
}

describe('buildScaffoldPlan', () => {
  describe('when install and git are enabled', () => {
    it('renders files and plans both commands in order', () => {
      const plan = buildScaffoldPlan(createConfig(), createTemplate());

      expect(plan.targetDirectory).toBe('/work/demo');
      expect(plan.files).toEqual([
        {
          contents: '{"name": "demo", "test": "bun test"}',
          path: 'package.json',
        },
        { contents: 'Copyright 2026 Ada Lovelace', path: 'LICENSE' },
        { contents: '{{packageName}}', path: 'raw.txt' },
      ]);
      expect(plan.commands).toEqual([
        { args: ['init'], command: 'git', label: 'git init' },
        { args: ['install'], command: 'bun', label: 'bun install' },
      ]);
    });
  });

  describe('when the project is private', () => {
    const template = createTemplate({
      files: [
        {
          contents:
            '{\n  "name": {{json:packageName}},\n{{privateProperty}}  "version": "0.1.0"\n}',
          render: true,
          source: 'package.json.tmpl',
          target: 'package.json',
        },
      ],
    });

    /**
     * Renders the fixture package manifest with the given privacy.
     *
     * @param isPrivate Whether the project is private.
     * @returns The parsed manifest.
     */
    function renderManifest(isPrivate: boolean): unknown {
      const contents = buildScaffoldPlan(createConfig({ private: isPrivate }), template).files[0]
        ?.contents;

      return JSON.parse(contents ?? '{}');
    }

    it('adds the private flag to package.json', () => {
      expect(renderManifest(true)).toEqual({ name: 'demo', private: true, version: '0.1.0' });
    });

    it('omits the private flag for public projects', () => {
      expect(renderManifest(false)).toEqual({ name: 'demo', version: '0.1.0' });
    });
  });

  describe('when keywords are provided', () => {
    const template = createTemplate({
      files: [
        {
          contents:
            '{\n  "name": {{json:packageName}},\n{{keywordsProperty}}  "version": "0.1.0"\n}',
          render: true,
          source: 'package.json.tmpl',
          target: 'package.json',
        },
      ],
    });

    /**
     * Renders the fixture package manifest with the given keywords.
     *
     * @param keywords Keywords to render.
     * @returns The parsed manifest.
     */
    function renderManifest(keywords: string[]): unknown {
      const contents = buildScaffoldPlan(createConfig({ keywords }), template).files[0]?.contents;

      return JSON.parse(contents ?? '{}');
    }

    it('adds the keywords array to package.json', () => {
      expect(renderManifest(['cli', 'scaffold'])).toEqual({
        keywords: ['cli', 'scaffold'],
        name: 'demo',
        version: '0.1.0',
      });
    });

    it('omits the keywords field when the list is empty', () => {
      expect(renderManifest([])).toEqual({ name: 'demo', version: '0.1.0' });
    });
  });

  describe('when the author is empty', () => {
    it('uses the package name as the copyright holder', () => {
      const plan = buildScaffoldPlan(createConfig({ author: '' }), createTemplate());
      const license = plan.files.find((file) => file.path === 'LICENSE');

      expect(license?.contents).toBe('Copyright 2026 demo');
    });
  });

  describe('when install and git are disabled', () => {
    it('plans no commands', () => {
      const plan = buildScaffoldPlan(
        createConfig({ git: false, install: false }),
        createTemplate(),
      );

      expect(plan.commands).toEqual([]);
    });
  });

  describe('when a template target escapes the project', () => {
    it('rejects the plan', () => {
      const template = createTemplate({
        files: [
          {
            contents: '',
            render: true,
            source: 'evil',
            target: '../evil',
          },
        ],
      });

      expect(() => buildScaffoldPlan(createConfig(), template)).toThrow(
        'Unsafe template target: ../evil',
      );
    });
  });
});

describe('formatScaffoldPlan', () => {
  describe('when the plan has files and commands', () => {
    it('lists the target, files, and commands', () => {
      const output = formatScaffoldPlan(buildScaffoldPlan(createConfig(), createTemplate()));

      expect(output).toContain('Dry run — no files written.');
      expect(output).toContain('Target: /work/demo');
      expect(output).toContain('  package.json');
      expect(output).toContain('  LICENSE');
      expect(output).toContain('  git init');
      expect(output).toContain('  bun install');
    });
  });

  describe('when the plan has no commands', () => {
    it('prints none', () => {
      const output = formatScaffoldPlan(
        buildScaffoldPlan(createConfig({ git: false, install: false }), createTemplate()),
      );

      expect(output).toContain('  none');
    });
  });
});
