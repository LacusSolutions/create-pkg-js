import { describe, expect, it } from 'bun:test';

import { createNodeFileSystem } from '../../../src/lib/filesystem';
import { DEFAULT_TEMPLATE_ROOT } from '../../../src/paths';
import { type PackageConfig } from '../../../src/scaffold/config';
import { resolveTestScripts } from '../../../src/scaffold/features/test-runners';
import {
  createDefaultFeatures,
  type FeatureSelections,
} from '../../../src/scaffold/features/types';
import { buildScaffoldPlan } from '../../../src/scaffold/plan';
import { loadFeatureTemplates, loadTemplate } from '../../../src/scaffold/template';

const fileSystem = createNodeFileSystem();
const templatePromise = loadTemplate(DEFAULT_TEMPLATE_ROOT, 'vanilla-js', fileSystem);
const featureTemplatesPromise = loadFeatureTemplates(DEFAULT_TEMPLATE_ROOT, fileSystem);

interface PlanOverrides extends Omit<Partial<PackageConfig>, 'features'> {
  features?: Partial<FeatureSelections>;
}

interface GeneratedPackage {
  [key: string]: unknown;
  devDependencies: Record<string, string>;
  exports: Record<string, unknown>;
  peerDependencies?: Record<string, string>;
  publishConfig?: unknown;
  scripts: Record<string, string>;
  types?: string;
}

async function buildPlan(overrides: PlanOverrides = {}): Promise<Map<string, string>> {
  const template = await templatePromise;
  const featureTemplates = await featureTemplatesPromise;
  const { features: featureOverrides, ...configOverrides } = overrides;
  const packageManager = configOverrides.packageManager ?? 'npm';
  const features: FeatureSelections = {
    ...createDefaultFeatures(packageManager),
    ...featureOverrides,
  };
  const config: PackageConfig = {
    author: 'Ada Lovelace',
    description: 'A demo package.',
    git: false,
    install: true,
    keywords: [],
    license: 'MIT',
    packageName: 'demo',
    private: false,
    targetDirectory: '/work/demo',
    template: 'vanilla-js',
    testCommand: resolveTestScripts(features).test,
    year: '2026',
    ...configOverrides,
    features,
    packageManager,
  };
  const plan = buildScaffoldPlan(config, template, featureTemplates);

  return new Map(plan.files.map((file) => [file.path, file.contents]));
}

function parsedPackageJson(files: Map<string, string>): GeneratedPackage {
  return JSON.parse(files.get('package.json') ?? '{}') as GeneratedPackage;
}

describe('composeFeatureFiles', () => {
  describe('when using the default Node testing setup', () => {
    it('generates node:test scripts and the structured README', async () => {
      const files = await buildPlan();
      const pkg = parsedPackageJson(files);

      expect(files.has('src/index.js')).toBe(true);
      expect(files.has('tests/index.test.js')).toBe(true);
      expect(files.get('tests/index.test.js')).toContain("from 'node:test'");
      expect(pkg.scripts).toMatchObject({
        'test': 'node --test',
        'test:watch': 'node --test --watch',
      });
      expect(pkg.scripts['test:coverage']).toContain("mkdirSync('coverage'");
      expect(pkg.publishConfig).toEqual({
        access: 'public',
        provenance: true,
        tag: 'latest',
      });
      expect(files.get('README.md')).toContain(
        '- Running the tests requires Node.js 20.17 or newer.',
      );
      expect(files.get('README.md')).toContain('npm run test # run the tests with node:test');
    });
  });

  describe('when Bun test is selected', () => {
    it('uses Bun test templates, scripts, and requirements', async () => {
      const files = await buildPlan({
        packageManager: 'bun',
        features: { testRunner: 'bun-test' },
      });
      const pkg = parsedPackageJson(files);

      expect(files.get('tests/index.test.js')).toContain("from 'bun:test'");
      expect(pkg.scripts.test).toBe('bun test');
      expect(pkg.scripts['test:watch']).toBe('bun test --watch');
      expect(pkg.scripts['test:coverage']).toBe(
        'bun test --coverage --coverage-reporter=text --coverage-reporter=lcov',
      );
      expect(files.get('README.md')).toContain('Running the tests requires Bun 1.4 or newer.');
    });
  });

  describe('when TypeScript is enabled', () => {
    it('replaces source and tests, adds tsconfig, declarations, and build config', async () => {
      const files = await buildPlan({
        features: { testRunner: 'node-test', typescript: true },
      });
      const pkg = parsedPackageJson(files);

      expect(files.has('src/index.js')).toBe(false);
      expect(files.has('tests/index.test.js')).toBe(false);
      expect(files.get('src/index.ts')).toContain('export function sayHi');
      expect(files.get('tests/index.test.ts')).toContain("from '../src/index'");
      expect(JSON.parse(files.get('tsconfig.json') ?? '{}')).toMatchObject({
        compilerOptions: { strict: true, types: ['bun'] },
        include: ['src/', 'tests/'],
      });
      expect(files.get('rollup.config.js')).toContain('rollup-plugin-dts');
      expect(files.get('rollup.config.js')).toContain("input: 'src/index.ts'");
      expect(pkg.scripts['type-check']).toBe('tsc --noEmit');
      expect(pkg.scripts.test).toBe('node --import tsx --test tests/index.test.ts');
      expect(pkg.types).toBe('./dist/index.d.ts');
      expect(pkg.exports['.']).toEqual({
        default: './dist/index.js',
        types: './dist/index.d.ts',
      });
      expect(pkg.devDependencies).toMatchObject({
        '@types/bun': '^1.4.5',
        '@types/node': '^20.19.43',
        'tsx': '^4.23.16',
        'typescript': '~6.0.3',
      });
      expect(files.get('README.md')).toContain('npm run type-check');
      expect(files.get('README.md')).toContain('src/index.ts into dist/ with type declarations');
    });

    it('uses bun test without tsx when the Bun runner is selected', async () => {
      const files = await buildPlan({
        packageManager: 'bun',
        features: { testRunner: 'bun-test', typescript: true },
      });
      const pkg = parsedPackageJson(files);

      expect(pkg.scripts.test).toBe('bun test');
      expect(pkg.devDependencies.tsx).toBeUndefined();
      expect(files.get('tests/index.test.ts')).toContain("from 'bun:test'");
    });
  });

  describe('when ESLint is enabled', () => {
    it('adds the selected factory, scripts, dependencies, and README entries', async () => {
      const files = await buildPlan({
        features: { eslint: true, eslintPreset: 'browser', testRunner: 'node-test' },
      });
      const pkg = parsedPackageJson(files);

      expect(files.get('eslint.config.mjs')).toBe(
        "import anyConfig from 'eslint-config-any';\n\nexport default anyConfig.browser({\n  ignores: [...anyConfig.files.ignores, 'package-lock.json'],\n});\n",
      );
      expect(pkg.scripts).toMatchObject({ 'lint': 'eslint', 'lint:fix': 'eslint --fix' });
      expect(pkg.devDependencies).toMatchObject({
        'eslint': '^10.17.0',
        'eslint-config-any': '^3.0.0-beta.3',
      });
      expect(pkg.devDependencies.typescript).toBe('~6.0.3');
      expect(files.get('README.md')).toContain('npm run lint # lint with ESLint');
    });

    it('ignores bun: imports when Bun test is selected', async () => {
      const files = await buildPlan({
        features: { eslint: true, eslintPreset: 'node', testRunner: 'bun-test' },
        packageManager: 'bun',
      });

      expect(files.get('eslint.config.mjs')).toContain(
        "ignores: [...anyConfig.files.ignores, 'package-lock.json'],",
      );
      expect(files.get('eslint.config.mjs')).toContain("ignore: ['^bun:'],");
      expect(files.get('eslint.config.mjs')).not.toContain('anyConfig.node();');
    });

    it('collapses the shared TypeScript dependency range', async () => {
      const files = await buildPlan({
        features: {
          eslint: true,
          eslintPreset: 'node',
          testRunner: 'node-test',
          typescript: true,
        },
      });

      expect(parsedPackageJson(files).devDependencies.typescript).toBe('~6.0.3');
    });
  });

  describe('when React is enabled', () => {
    it('generates the automatic runtime with peer dependencies and JSX build config', async () => {
      const files = await buildPlan({
        features: { react: true, testRunner: 'node-test' },
      });
      const pkg = parsedPackageJson(files);

      expect(files.has('src/index.js')).toBe(false);
      expect(files.get('src/index.jsx')).toContain('// @jsxRuntime automatic');
      expect(files.get('tests/index.test.jsx')).toContain('ReactDOMServer');
      expect(pkg.peerDependencies?.react).toBe('^19.0.0');
      expect(pkg.devDependencies).toMatchObject({
        'esbuild': '^0.28.2',
        'react': '^19.0.0',
        'react-dom': '^19.0.0',
        'rollup-plugin-esbuild': '^6.2.1',
        'tsx': '^4.23.16',
      });
      expect(pkg.devDependencies['@types/react']).toBeUndefined();
      expect(files.get('rollup.config.js')).toContain("jsx: 'automatic'");
      expect(files.get('rollup.config.js')).toContain('react/jsx-runtime');
      expect(files.get('README.md')).toContain('React 19 or newer is a peer dependency.');
      expect(files.get('README.md')).toContain('import { SayHi }');
      expect(pkg.scripts.test).toBe('node --import tsx --test tests/index.test.jsx');
    });

    it('uses classic runtime for React 16.8 JavaScript', async () => {
      const files = await buildPlan({
        features: { react: true, reactMinVersion: '16.8', testRunner: 'node-test' },
      });
      const pkg = parsedPackageJson(files);

      expect(files.get('src/index.jsx')).toContain("import React, { useMemo } from 'react';");
      expect(files.get('src/index.jsx')).not.toContain('@jsxRuntime automatic');
      expect(files.get('rollup.config.js')).toContain("jsx: 'transform'");
      expect(files.get('rollup.config.js')).not.toContain('react/jsx-runtime');
      expect(pkg.peerDependencies?.react).toBe('^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0');
      expect(files.get('README.md')).toContain('React 16.8 or newer is a peer dependency.');
    });

    it('composes TypeScript and React settings', async () => {
      const files = await buildPlan({
        features: {
          react: true,
          reactMinVersion: '18',
          testRunner: 'node-test',
          typescript: true,
        },
      });
      const pkg = parsedPackageJson(files);
      const tsconfig = JSON.parse(files.get('tsconfig.json') ?? '{}') as {
        compilerOptions: { jsx: string };
      };

      expect(files.has('src/index.tsx')).toBe(true);
      expect(tsconfig.compilerOptions.jsx).toBe('react-jsx');
      expect(pkg.devDependencies).toMatchObject({
        '@types/react': '^18.3.33',
        '@types/react-dom': '^18.3.7',
        'react': '^18.0.0',
        'typescript': '~6.0.3',
      });
      expect(pkg.peerDependencies?.react).toBe('^18.0.0 || ^19.0.0');
      expect(pkg.scripts.test).toBe('node --import tsx --test tests/index.test.tsx');
      expect(files.get('rollup.config.js')).toContain("input: 'src/index.tsx'");
      expect(files.get('rollup.config.js')).toContain("jsx: 'automatic'");
      expect(files.get('rollup.config.js')).toContain('react/jsx-runtime');
    });

    it('uses classic TypeScript JSX for React 16.8', async () => {
      const files = await buildPlan({
        features: {
          react: true,
          reactMinVersion: '16.8',
          testRunner: 'node-test',
          typescript: true,
        },
      });
      const tsconfig = JSON.parse(files.get('tsconfig.json') ?? '{}') as {
        compilerOptions: { jsx: string };
      };

      expect(tsconfig.compilerOptions.jsx).toBe('react');
      expect(files.get('src/index.tsx')).toContain('React.ReactElement');
      expect(files.get('rollup.config.js')).toContain("jsx: 'transform'");
    });
  });

  describe('when other test runners are selected', () => {
    it('generates Vitest config and tests', async () => {
      const files = await buildPlan({
        features: { react: true, testRunner: 'vitest' },
      });
      const pkg = parsedPackageJson(files);

      expect(files.get('vitest.config.js')).toContain("runtime: 'automatic',");
      expect(files.get('tests/index.test.jsx')).toContain("from 'vitest'");
      expect(pkg.scripts).toMatchObject({
        'test': 'vitest run',
        'test:watch': 'vitest',
        'test:coverage': 'vitest run --coverage',
      });
      expect(pkg.devDependencies).toMatchObject({
        '@vitest/coverage-v8': '^5.1.2',
        'vite': '^8.4.4',
        'vitest': '^5.1.2',
      });
      expect(files.get('.gitignore')).toContain('.vitest/');
    });

    it('generates Jest config and tests', async () => {
      const files = await buildPlan({
        features: { react: true, reactMinVersion: '16.8', testRunner: 'jest' },
      });
      const pkg = parsedPackageJson(files);

      expect(files.get('jest.config.js')).toContain("runtime: 'classic'");
      expect(files.get('tests/index.test.jsx')).toContain("from '@jest/globals'");
      expect(pkg.scripts).toMatchObject({
        test: 'node --experimental-vm-modules node_modules/jest/bin/jest.js',
      });
      expect(pkg.devDependencies).toMatchObject({
        '@jest/globals': '^30.5.2',
        'jest-environment-jsdom': '^30.5.2',
        'jest': '^30.5.2',
      });
      expect(pkg.devDependencies['ts-jest']).toBeUndefined();
    });

    it('places tests beside source files and adjusts imports and scripts', async () => {
      const files = await buildPlan({
        features: {
          testLocation: 'colocated',
          testRunner: 'node-test',
          typescript: true,
        },
      });

      expect(files.has('tests/index.test.ts')).toBe(false);
      expect(files.get('src/index.test.ts')).toContain("from './index'");
      expect(parsedPackageJson(files).scripts.test).toBe(
        'node --import tsx --test src/index.test.ts',
      );
    });
  });

  describe('when Husky and Git hook add-ons are enabled', () => {
    it('renders placeholders when no hook preset is selected', async () => {
      const files = await buildPlan({
        features: { husky: true, testRunner: 'node-test' },
        git: true,
      });
      const pkg = parsedPackageJson(files);

      expect(pkg.scripts.prepare).toBe('husky');
      expect(pkg.devDependencies.husky).toBe('^9.1.7');
      expect(files.get('.husky/pre-commit')).toBe(
        'echo "No pre-commit hook defined. Skipping..."\n',
      );
      expect(files.get('.husky/commit-msg')).toContain('No commit-msg hook');
      expect(files.get('.husky/pre-push')).toContain('No pre-push hook');
      expect(files.get('README.md')).toContain('## Git hooks');
    });

    it('composes quality, lint-staged, and commitlint on one Husky setup', async () => {
      const files = await buildPlan({
        features: {
          commitlint: true,
          eslint: true,
          eslintPreset: 'node',
          husky: true,
          huskyQuality: true,
          lintStaged: true,
          testRunner: 'node-test',
          typescript: true,
        },
        git: true,
        packageManager: 'pnpm',
      });
      const pkg = parsedPackageJson(files);

      expect(pkg.devDependencies.husky).toBe('^9.1.7');
      expect(pkg.devDependencies['lint-staged']).toBe('^17.6.3');
      expect(pkg.devDependencies['@commitlint/cli']).toBe('^21.3.0');
      expect(pkg['lint-staged']).toMatchObject({
        '*.md': ['eslint --fix'],
        '*.{js,cjs,mjs,ts,mts}': ['eslint --fix'],
      });
      expect(files.get('.husky/pre-commit')).toBe('pnpm exec lint-staged\n');
      expect(files.get('.husky/commit-msg')).toBe('pnpm exec commitlint --edit "$1"\n');
      expect(files.get('.husky/pre-push')).toBe(
        'pnpm run type-check\npnpm run lint\npnpm run test\n',
      );
      expect(files.get('.commitlintrc')).toContain('@commitlint/config-conventional');
    });
  });

  describe('when Semantic Release is enabled', () => {
    it('adds release configuration, workflow, dependencies, and README section', async () => {
      const files = await buildPlan({
        features: {
          eslint: true,
          eslintPreset: 'node',
          husky: true,
          semanticRelease: true,
          testRunner: 'bun-test',
          typescript: true,
        },
        git: true,
        packageManager: 'bun',
      });
      const pkg = parsedPackageJson(files);
      const workflow = files.get('.github/workflows/release.yml') ?? '';
      const readme = files.get('README.md') ?? '';

      const releaserc = JSON.parse(files.get('.releaserc') ?? '{}') as {
        branches: unknown[];
        plugins: unknown[];
      };

      expect(releaserc.branches[0]).toBe('main');
      expect(releaserc.plugins).toContain('@semantic-release/github');
      expect(workflow).toContain('fetch-depth: 0');
      expect(workflow).toContain('npm run release');
      expect(workflow).toContain('HUSKY: 0');
      expect(workflow).toContain('bun install --frozen-lockfile');
      expect(workflow).toContain('bun run type-check');
      expect(workflow).toContain('bun run lint');
      expect(pkg.scripts.release).toBe('semantic-release');
      expect(pkg.devDependencies).toMatchObject({
        '@semantic-release/commit-analyzer': '^14.0.0',
        '@semantic-release/github': '^12.0.11',
        '@semantic-release/npm': '^14.0.0',
        '@semantic-release/release-notes-generator': '^15.0.1',
        'conventional-changelog-conventionalcommits': '^10.4.1',
        'semantic-release': '^26.0.2',
      });
      expect(readme.indexOf('## Git hooks')).toBeLessThan(readme.indexOf('## Releasing'));
      expect(readme).toContain('## Releasing');
    });

    it('renders package-manager-specific workflow setup steps', async () => {
      const files = await buildPlan({
        features: { semanticRelease: true, testRunner: 'node-test' },
        git: true,
        packageManager: 'pnpm',
      });
      const workflow = files.get('.github/workflows/release.yml') ?? '';

      expect(workflow).toContain('npm install -g pnpm@11');
      expect(workflow).toContain('pnpm install --frozen-lockfile');
      expect(workflow).not.toContain('HUSKY: 0');
      expect(workflow).not.toContain('setup-bun');
    });
  });

  describe('when incompatible feature states are composed directly', () => {
    it('rejects Bun test with a non-Bun package manager', async () => {
      await expect(
        buildPlan({
          features: { testRunner: 'bun-test' },
          packageManager: 'npm',
        }),
      ).rejects.toThrow('Bun test requires the Bun package manager');
    });

    it('rejects Husky without Git initialization', async () => {
      await expect(
        buildPlan({ features: { husky: true, testRunner: 'node-test' }, git: false }),
      ).rejects.toThrow('Git hooks require Git initialization.');
    });

    it('rejects lint-staged without a linter', async () => {
      await expect(
        buildPlan({
          features: {
            husky: true,
            lintStaged: true,
            testRunner: 'node-test',
          },
          git: true,
        }),
      ).rejects.toThrow('Git hook script "lint-staged" requires a linter feature');
    });

    it('rejects Semantic Release for a private package', async () => {
      await expect(
        buildPlan({
          features: { semanticRelease: true, testRunner: 'node-test' },
          git: true,
          private: true,
        }),
      ).rejects.toThrow(
        'Semantic Release requires a publishable package; "demo" is marked private',
      );
    });
  });
});
