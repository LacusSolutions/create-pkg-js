import { describe, expect, it } from 'bun:test';

import {
  buildTestRunnerContribution,
  resolveTestFile,
  resolveTestScripts,
  resolveTestTemplate,
  testRequirementNote,
} from '../../../src/scaffold/features/test-runners';
import { type FeatureSelections } from '../../../src/scaffold/features/types';

function selections(overrides: Partial<FeatureSelections> = {}): FeatureSelections {
  return {
    commitlint: false,
    eslint: false,
    eslintPreset: 'node',
    husky: false,
    huskyQuality: false,
    lintStaged: false,
    react: false,
    reactMinVersion: '19',
    semanticRelease: false,
    testLocation: 'tests',
    testRunner: 'node-test',
    typescript: false,
    ...overrides,
  };
}

describe('resolveTestFile', () => {
  it('resolves JavaScript and TypeScript files in every location', () => {
    expect(resolveTestFile(selections())).toEqual({
      extension: 'js',
      importSpecifier: '../src/index.js',
      path: 'tests/index.test.js',
    });
    expect(resolveTestFile(selections({ testLocation: 'colocated', typescript: true }))).toEqual({
      extension: 'ts',
      importSpecifier: './index',
      path: 'src/index.test.ts',
    });
    expect(resolveTestFile(selections({ testLocation: 'src-tests' }))).toEqual({
      extension: 'js',
      importSpecifier: '../index.js',
      path: 'src/__tests__/index.test.js',
    });
  });

  it('uses JSX/TSX extensions for React', () => {
    expect(resolveTestFile(selections({ react: true }))).toEqual({
      extension: 'jsx',
      importSpecifier: '../src/index.jsx',
      path: 'tests/index.test.jsx',
    });
    expect(resolveTestFile(selections({ react: true, typescript: true }))).toEqual({
      extension: 'tsx',
      importSpecifier: '../src/index',
      path: 'tests/index.test.tsx',
    });
  });
});

describe('resolveTestScripts', () => {
  it('uses Node test discovery for plain JavaScript', () => {
    expect(resolveTestScripts(selections())).toEqual({
      'test': 'node --test',
      'test:watch': 'node --test --watch',
      'test:coverage':
        "node -e \"require('node:fs').mkdirSync('coverage',{recursive:true})\" && node --test --experimental-test-coverage --test-reporter=spec --test-reporter=lcov --test-reporter-destination=stdout --test-reporter-destination=coverage/lcov.info",
    });
  });

  it('passes an explicit test file and loader for TypeScript', () => {
    const scripts = resolveTestScripts(selections({ testLocation: 'colocated', typescript: true }));

    expect(scripts.test).toBe('node --import tsx --test src/index.test.ts');
    expect(scripts['test:watch']).toBe('node --import tsx --test --watch src/index.test.ts');
    expect(scripts['test:coverage']).toContain('--test-reporter=lcov');
    expect(scripts['test:coverage']?.endsWith('src/index.test.ts')).toBe(true);
  });

  it('uses Bun test scripts', () => {
    expect(resolveTestScripts(selections({ testRunner: 'bun-test' }))).toEqual({
      'test': 'bun test',
      'test:watch': 'bun test --watch',
      'test:coverage': 'bun test --coverage --coverage-reporter=text --coverage-reporter=lcov',
    });
  });

  it('uses Vitest scripts', () => {
    expect(resolveTestScripts(selections({ testRunner: 'vitest' }))).toEqual({
      'test': 'vitest run',
      'test:watch': 'vitest',
      'test:coverage': 'vitest run --coverage',
    });
  });

  it('uses Jest ESM scripts', () => {
    expect(resolveTestScripts(selections({ testRunner: 'jest' }))).toEqual({
      'test': 'node --experimental-vm-modules node_modules/jest/bin/jest.js',
      'test:coverage': 'node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage',
    });
  });
});

describe('resolveTestTemplate', () => {
  it('selects a runner and variant template', () => {
    expect(resolveTestTemplate(selections({ react: true, reactMinVersion: '16.8' }))).toEqual({
      target: 'tests/index.test.jsx',
      template: 'test-runners/node-test/react-classic.jsx.tmpl',
      values: { sourceImport: '../src/index.jsx' },
    });
    expect(resolveTestTemplate(selections({ testRunner: 'vitest', typescript: true }))).toEqual({
      target: 'tests/index.test.ts',
      template: 'test-runners/vitest/vanilla.ts.tmpl',
      values: { sourceImport: '../src/index' },
    });
  });
});

describe('testRequirementNote', () => {
  it('describes the runtime requirement of each runner', () => {
    expect(testRequirementNote('node-test')).toContain('Node.js 20.17');
    expect(testRequirementNote('bun-test')).toContain('Bun 1.4');
    expect(testRequirementNote('vitest')).toContain('Node.js 22.12');
    expect(testRequirementNote('jest')).toContain('Node.js');
  });
});

describe('buildTestRunnerContribution', () => {
  it('adds tsx for TypeScript under node-test', () => {
    expect(buildTestRunnerContribution(selections({ typescript: true })).devDependencies).toEqual({
      tsx: '^4.23.16',
    });
  });

  it('adds runner dependencies and config files', () => {
    const vitest = buildTestRunnerContribution(
      selections({ react: true, reactMinVersion: '16.8', testRunner: 'vitest' }),
    );

    expect(vitest.devDependencies).toEqual({
      '@vitest/coverage-v8': '^5.1.2',
      'vite': '^8.4.4',
      'vitest': '^5.1.2',
    });
    expect(vitest.files).toContainEqual({
      target: 'vitest.config.js',
      template: 'test-runners/vitest/vitest.config.js.tmpl',
      values: { oxcBlock: "  oxc: {\n    jsx: {\n      runtime: 'classic',\n    },\n  },\n" },
    });
    expect(vitest.gitignoreEntries).toEqual(['.vitest/']);
  });

  it('adds conditional Jest dependencies and config variants', () => {
    const jsReact = buildTestRunnerContribution(selections({ react: true, testRunner: 'jest' }));
    const tsReact = buildTestRunnerContribution(
      selections({ react: true, testRunner: 'jest', typescript: true }),
    );

    expect(jsReact.devDependencies['babel-jest']).toBe('^30.5.2');
    expect(jsReact.devDependencies['ts-jest']).toBeUndefined();
    expect(tsReact.devDependencies['ts-jest']).toBe('^29.4.15');
    expect(tsReact.devDependencies['babel-jest']).toBeUndefined();
    expect(tsReact.files.at(-1)?.template).toBe('test-runners/jest/jest.react-ts.js');
  });

  it('adds bunfig only for classic React JavaScript on Bun test', () => {
    const classic = buildTestRunnerContribution(
      selections({ react: true, reactMinVersion: '16.8', testRunner: 'bun-test' }),
    );
    const automatic = buildTestRunnerContribution(
      selections({ react: true, testRunner: 'bun-test' }),
    );

    expect(classic.files).toEqual([
      { target: 'bunfig.toml', template: 'test-runners/bun-test/bunfig.toml' },
    ]);
    expect(automatic.files).toEqual([]);
  });
});
