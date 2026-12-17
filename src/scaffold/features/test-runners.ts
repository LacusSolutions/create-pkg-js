import { type FeatureSelections, type TestRunner } from './types';

export interface TestFileLocation {
  extension: string;
  importSpecifier: string;
  path: string;
}

export interface FeatureFileTemplate {
  target: string;
  template: string;
  values?: Readonly<Record<string, string>>;
}

export interface TestRunnerContribution {
  devDependencies: Readonly<Record<string, string>>;
  files: readonly FeatureFileTemplate[];
  gitignoreEntries: readonly string[];
  requirementNotes: readonly string[];
  scripts: Readonly<Record<string, string>>;
  testTemplate: FeatureFileTemplate;
}

const NODE_COVERAGE_FLAGS =
  '--experimental-test-coverage --test-reporter=spec --test-reporter=lcov '
  + '--test-reporter-destination=stdout --test-reporter-destination=coverage/lcov.info';

/**
 * Resolves the generated test file path and its source import specifier.
 *
 * @param selections Feature selections that determine language, framework,
 *   runner, and placement.
 * @returns The test file location details.
 */
export function resolveTestFile(
  selections: Pick<FeatureSelections, 'react' | 'testLocation' | 'testRunner' | 'typescript'>,
): TestFileLocation {
  const extension = selections.typescript
    ? selections.react
      ? 'tsx'
      : 'ts'
    : selections.react
      ? 'jsx'
      : 'js';
  const importExtension = selections.typescript ? '' : selections.react ? '.jsx' : '.js';

  if (selections.testLocation === 'colocated') {
    return {
      extension,
      importSpecifier: `./index${importExtension}`,
      path: `src/index.test.${extension}`,
    };
  }

  if (selections.testLocation === 'src-tests') {
    return {
      extension,
      importSpecifier: `../index${importExtension}`,
      path: `src/__tests__/index.test.${extension}`,
    };
  }

  return {
    extension,
    importSpecifier: `../src/index${importExtension}`,
    path: `tests/index.test.${extension}`,
  };
}

/**
 * Resolves the package.json test scripts for the selected runner.
 *
 * @param selections Feature selections.
 * @returns The test, watch, and coverage scripts for the runner.
 */
export function resolveTestScripts(
  selections: Pick<FeatureSelections, 'react' | 'testLocation' | 'testRunner' | 'typescript'>,
): Record<string, string> {
  const file = resolveTestFile(selections);

  switch (selections.testRunner) {
    case 'bun-test':
      return {
        'test': 'bun test',
        'test:watch': 'bun test --watch',
        'test:coverage': 'bun test --coverage --coverage-reporter=text --coverage-reporter=lcov',
      };

    case 'jest': {
      const command = 'node --experimental-vm-modules node_modules/jest/bin/jest.js';

      return {
        'test': command,
        'test:coverage': `${command} --coverage`,
      };
    }

    case 'node-test': {
      const usesLoader = selections.typescript || selections.react;
      const command = usesLoader ? `node --import tsx --test ${file.path}` : 'node --test';
      const watch = usesLoader
        ? `node --import tsx --test --watch ${file.path}`
        : 'node --test --watch';
      const coverage = usesLoader
        ? `node --import tsx --test ${NODE_COVERAGE_FLAGS} ${file.path}`
        : `node --test ${NODE_COVERAGE_FLAGS}`;

      return {
        'test': command,
        'test:watch': watch,
        'test:coverage': `node -e "require('node:fs').mkdirSync('coverage',{recursive:true})" && ${coverage}`,
      };
    }

    case 'vitest':
      return {
        'test': 'vitest run',
        'test:watch': 'vitest',
        'test:coverage': 'vitest run --coverage',
      };
  }
}

/**
 * Resolves the feature template used for the selected test file.
 *
 * @param selections Feature selections.
 * @returns The test template descriptor.
 */
export function resolveTestTemplate(
  selections: Pick<
    FeatureSelections,
    'react' | 'reactMinVersion' | 'testLocation' | 'testRunner' | 'typescript'
  >,
): FeatureFileTemplate {
  const file = resolveTestFile(selections);
  const variant = selections.react
    ? `react-${selections.reactMinVersion === '16.8' ? 'classic' : 'automatic'}.${file.extension}.tmpl`
    : `vanilla.${file.extension}.tmpl`;

  return {
    target: file.path,
    template: `test-runners/${selections.testRunner}/${variant}`,
    values: { sourceImport: file.importSpecifier },
  };
}

/**
 * Returns the requirement note contributed to the README by the test runner.
 *
 * @param runner Selected test runner.
 * @returns A markdown list item.
 */
export function testRequirementNote(runner: TestRunner): string {
  switch (runner) {
    case 'bun-test':
      return '- Running the tests requires Bun 1.4 or newer.';

    case 'jest':
      return '- Running the tests requires Node.js 20.17 or newer.';

    case 'node-test':
      return '- Running the tests requires Node.js 20.17 or newer.';

    case 'vitest':
      return '- Running the tests requires Node.js 22.12 or newer (Node.js 22, 24, or 26+). With Bun, use `bun run test` instead of `bun test`.';
  }
}

/**
 * Builds every template, dependency, script, and README contribution owned by
 * the selected unit-testing member.
 *
 * @param selections Feature selections.
 * @returns The test-runner contribution.
 */
export function buildTestRunnerContribution(
  selections: Pick<
    FeatureSelections,
    'react' | 'reactMinVersion' | 'testLocation' | 'testRunner' | 'typescript'
  >,
): TestRunnerContribution {
  const testTemplate = resolveTestTemplate(selections);
  const scripts = resolveTestScripts(selections);
  const files: FeatureFileTemplate[] = [];

  if (
    selections.testRunner === 'bun-test'
    && selections.react
    && selections.reactMinVersion === '16.8'
    && !selections.typescript
  ) {
    files.push({
      target: 'bunfig.toml',
      template: 'test-runners/bun-test/bunfig.toml',
    });
  }

  const result: TestRunnerContribution = {
    devDependencies: {},
    files,
    gitignoreEntries: [],
    requirementNotes: [testRequirementNote(selections.testRunner)],
    scripts,
    testTemplate,
  };

  switch (selections.testRunner) {
    case 'bun-test':
      return result;

    case 'jest': {
      const devDependencies: Record<string, string> = {
        '@jest/globals': '^30.5.2',
        'jest': '^30.5.2',
      };

      if (selections.typescript) {
        devDependencies['ts-jest'] = '^29.4.15';
      }

      if (selections.react) {
        devDependencies['jest-environment-jsdom'] = '^30.5.2';
      }

      if (selections.react && !selections.typescript) {
        devDependencies['@babel/core'] = '^7.29.20';
        devDependencies['@babel/preset-env'] = '^7.29.20';
        devDependencies['@babel/preset-react'] = '^7.29.17';
        devDependencies['babel-jest'] = '^30.5.2';
      }

      let config: FeatureFileTemplate;

      if (selections.react && selections.typescript) {
        config = {
          target: 'jest.config.js',
          template: 'test-runners/jest/jest.react-ts.js',
        };
      } else if (selections.react) {
        config = {
          target: 'jest.config.js',
          template: 'test-runners/jest/jest.react.js.tmpl',
          values: {
            runtime: selections.reactMinVersion === '16.8' ? 'classic' : 'automatic',
          },
        };
      } else if (selections.typescript) {
        config = {
          target: 'jest.config.js',
          template: 'test-runners/jest/jest.node-ts.js',
        };
      } else {
        config = {
          target: 'jest.config.js',
          template: 'test-runners/jest/jest.node.js',
        };
      }

      return {
        ...result,
        devDependencies,
        files: [...result.files, config],
      };
    }

    case 'node-test':
      return {
        ...result,
        devDependencies: selections.typescript || selections.react ? { tsx: '^4.23.16' } : {},
      };

    case 'vitest': {
      const oxcBlock = selections.react
        ? `  oxc: {\n    jsx: {\n      runtime: '${selections.reactMinVersion === '16.8' ? 'classic' : 'automatic'}',\n    },\n  },\n`
        : '';

      return {
        ...result,
        devDependencies: {
          '@vitest/coverage-v8': '^5.1.2',
          'vite': '^8.4.4',
          'vitest': '^5.1.2',
        },
        files: [
          ...result.files,
          {
            target: 'vitest.config.js',
            template: 'test-runners/vitest/vitest.config.js.tmpl',
            values: { oxcBlock },
          },
        ],
        gitignoreEntries: ['.vitest/'],
      };
    }
  }
}
