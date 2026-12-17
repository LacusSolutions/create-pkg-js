import { deepStrictEqual, equal, ok } from 'node:assert/strict';

import { type SupportedPackageManager } from '../../../src/package-manager';
import {
  ESLINT_PRESETS,
  type FeatureSelections,
  type ReactMinVersion,
} from '../../../src/scaffold/features/types';
import { type FeatureCombination } from './combinations';

interface ReactOracle {
  classic: boolean;
  devRange: string;
  esbuildJsx: 'automatic' | 'transform';
  jsxOption: 'react-jsx' | 'react';
  peerRange: string;
  typesReact: string;
  typesReactDom: string;
}

const REACT_ORACLE: Readonly<Record<ReactMinVersion, ReactOracle>> = {
  '16.8': {
    classic: true,
    devRange: '^16.8.0',
    esbuildJsx: 'transform',
    jsxOption: 'react',
    peerRange: '^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0',
    typesReact: '^16.14.72',
    typesReactDom: '^16.9.25',
  },
  '17': {
    classic: false,
    devRange: '^17.0.0',
    esbuildJsx: 'automatic',
    jsxOption: 'react-jsx',
    peerRange: '^17.0.0 || ^18.0.0 || ^19.0.0',
    typesReact: '^17.0.95',
    typesReactDom: '^17.0.26',
  },
  '18': {
    classic: false,
    devRange: '^18.0.0',
    esbuildJsx: 'automatic',
    jsxOption: 'react-jsx',
    peerRange: '^18.0.0 || ^19.0.0',
    typesReact: '^18.3.33',
    typesReactDom: '^18.3.7',
  },
  '19': {
    classic: false,
    devRange: '^19.0.0',
    esbuildJsx: 'automatic',
    jsxOption: 'react-jsx',
    peerRange: '^19.0.0',
    typesReact: '^19.3.4',
    typesReactDom: '^19.3.0',
  },
};

const NODE_COVERAGE_FLAGS =
  '--experimental-test-coverage --test-reporter=spec --test-reporter=lcov '
  + '--test-reporter-destination=stdout --test-reporter-destination=coverage/lcov.info';

const BASE_GITIGNORE = ['node_modules/', 'dist/', 'coverage/', '*.log', '.DS_Store'];

const BASE_REQUIREMENT = '- Node.js 20.17 or newer, or Bun 1.1 or newer.';

const RUNNER_IMPORTS: Readonly<Record<FeatureSelections['testRunner'], string>> = {
  'bun-test': "from 'bun:test'",
  'jest': "from '@jest/globals'",
  'node-test': "from 'node:test'",
  'vitest': "from 'vitest'",
};

const RUNNER_REQUIREMENTS: Readonly<Record<FeatureSelections['testRunner'], string>> = {
  'bun-test': '- Running the tests requires Bun 1.4 or newer.',
  'jest': '- Running the tests requires Node.js 20.17 or newer.',
  'node-test': '- Running the tests requires Node.js 20.17 or newer.',
  'vitest':
    '- Running the tests requires Node.js 22.12 or newer (Node.js 22, 24, or 26+). With Bun, use `bun run test` instead of `bun test`.',
};

const TEST_COMMENTS: Readonly<Record<FeatureSelections['testRunner'], string>> = {
  'bun-test': 'run the tests with Bun test',
  'jest': 'run the tests with Jest',
  'node-test': 'run the tests with node:test',
  'vitest': 'run the tests with Vitest',
};

const HUSKY_PLACEHOLDERS = {
  'commit-msg': 'echo "No commit-msg hook defined. Skipping..."\n',
  'pre-commit': 'echo "No pre-commit hook defined. Skipping..."\n',
  'pre-push': 'echo "No pre-push hook defined. Skipping..."\n',
} as const;

/**
 * Resolves the source file path for a selection.
 *
 * @param features Feature selections.
 * @returns Generated source path.
 */
export function expectedSourcePath(features: FeatureSelections): string {
  const extension = features.typescript
    ? features.react
      ? 'tsx'
      : 'ts'
    : features.react
      ? 'jsx'
      : 'js';

  return `src/index.${extension}`;
}

/**
 * Resolves the test file path for a selection.
 *
 * @param features Feature selections.
 * @returns Generated test path.
 */
export function expectedTestPath(features: FeatureSelections): string {
  const extension = features.typescript
    ? features.react
      ? 'tsx'
      : 'ts'
    : features.react
      ? 'jsx'
      : 'js';

  switch (features.testLocation) {
    case 'colocated':
      return `src/index.test.${extension}`;
    case 'src-tests':
      return `src/__tests__/index.test.${extension}`;
    case 'tests':
      return `tests/index.test.${extension}`;
  }
}

/**
 * Resolves the import path used by the generated test file.
 *
 * @param features Feature selections.
 * @returns Relative import specifier without extension when TypeScript.
 */
export function expectedTestImport(features: FeatureSelections): string {
  const extension = features.typescript ? '' : features.react ? '.jsx' : '.js';
  const target = `index${extension}`;

  switch (features.testLocation) {
    case 'colocated':
      return `./${target}`;
    case 'src-tests':
      return `../${target}`;
    case 'tests':
      return `../src/${target}`;
  }
}

function expectedRunnerScripts(features: FeatureSelections): Record<string, string> {
  const testPath = expectedTestPath(features);

  switch (features.testRunner) {
    case 'bun-test':
      return {
        'test': 'bun test',
        'test:coverage': 'bun test --coverage --coverage-reporter=text --coverage-reporter=lcov',
        'test:watch': 'bun test --watch',
      };

    case 'jest': {
      const command = 'node --experimental-vm-modules node_modules/jest/bin/jest.js';

      return {
        'test': command,
        'test:coverage': `${command} --coverage`,
      };
    }

    case 'node-test': {
      const usesLoader = features.typescript || features.react;
      const testCommand = usesLoader ? `node --import tsx --test ${testPath}` : 'node --test';
      const coverage = usesLoader
        ? `node --import tsx --test ${NODE_COVERAGE_FLAGS} ${testPath}`
        : `node --test ${NODE_COVERAGE_FLAGS}`;

      return {
        'test': testCommand,
        'test:coverage': `node -e "require('node:fs').mkdirSync('coverage',{recursive:true})" && ${coverage}`,
        'test:watch': usesLoader
          ? `node --import tsx --test --watch ${testPath}`
          : 'node --test --watch',
      };
    }

    case 'vitest':
      return {
        'test': 'vitest run',
        'test:coverage': 'vitest run --coverage',
        'test:watch': 'vitest',
      };
  }
}

function expectedRunnerDependencies(features: FeatureSelections): Record<string, string> {
  switch (features.testRunner) {
    case 'bun-test':
      return {};

    case 'jest': {
      const dependencies: Record<string, string> = {
        '@jest/globals': '^30.5.2',
        'jest': '^30.5.2',
      };

      if (features.typescript) {
        dependencies['ts-jest'] = '^29.4.15';
      }

      if (features.react) {
        dependencies['jest-environment-jsdom'] = '^30.5.2';
      }

      if (features.react && !features.typescript) {
        dependencies['@babel/core'] = '^7.29.20';
        dependencies['@babel/preset-env'] = '^7.29.20';
        dependencies['@babel/preset-react'] = '^7.29.17';
        dependencies['babel-jest'] = '^30.5.2';
      }

      return dependencies;
    }

    case 'node-test':
      return features.typescript || features.react ? { tsx: '^4.23.16' } : {};

    case 'vitest':
      return {
        '@vitest/coverage-v8': '^5.1.2',
        'vite': '^8.4.4',
        'vitest': '^5.1.2',
      };
  }
}

function expectedLintStagedGlob(features: FeatureSelections): string {
  const extensions = ['js', 'cjs', 'mjs'];

  if (features.react) {
    extensions.push('jsx');
  }

  if (features.typescript) {
    extensions.push('ts', 'mts');
  }

  if (features.react && features.typescript) {
    extensions.push('tsx');
  }

  return `*.{${extensions.join(',')}}`;
}

function expectedEslintExtraOptions(features: FeatureSelections): string {
  const rules: string[] = [];

  if (features.testRunner === 'bun-test') {
    rules.push(
      "    'import-x/no-unresolved': [",
      "      'error',",
      '      {',
      '        amd: true,',
      '        caseSensitive: true,',
      '        caseSensitiveStrict: true,',
      '        commonjs: true,',
      "        ignore: ['^bun:'],",
      '      },',
      '    ],',
    );
  }

  if (features.react && !features.typescript && features.reactMinVersion === '16.8') {
    rules.push(
      "    'no-unused-vars': [",
      "      'error',",
      '      {',
      "        args: 'all',",
      "        argsIgnorePattern: '^_',",
      '        ignoreRestSiblings: true,',
      "        varsIgnorePattern: '^React$',",
      '      },',
      '    ],',
    );
  }

  return rules.length === 0 ? '' : ['', '  rules: {', ...rules, '  },'].join('\n');
}

function expectedExec(packageManager: SupportedPackageManager, binary: string): string {
  switch (packageManager) {
    case 'bun':
      return `bun x ${binary}`;
    case 'npm':
      return `npx ${binary}`;
    case 'pnpm':
      return `pnpm exec ${binary}`;
    case 'yarn':
      return `yarn ${binary}`;
  }
}

function expectedPackageJson(combination: FeatureCombination): Record<string, unknown> {
  const { features, packageManager } = combination;
  const react = features.react ? REACT_ORACLE[features.reactMinVersion] : null;
  const scripts: Record<string, string> = {
    ...expectedRunnerScripts(features),
    build: 'rollup --config',
    prepack: `${packageManager} run build`,
  };

  if (features.typescript) {
    scripts['type-check'] = 'tsc --noEmit';
  }

  if (features.eslint) {
    scripts.lint = 'eslint';
    scripts['lint:fix'] = 'eslint --fix';
  }

  if (features.husky) {
    scripts.prepare = 'husky';
  }

  if (features.semanticRelease) {
    scripts.release = 'semantic-release';
  }

  const devDependencies: Record<string, string> = { rollup: '^4.70.0' };

  if (features.typescript) {
    Object.assign(devDependencies, {
      '@types/bun': '^1.4.5',
      '@types/node': '^20.19.43',
      'esbuild': '^0.28.2',
      'rollup-plugin-delete': '^3.0.2',
      'rollup-plugin-dts': '^6.5.1',
      'rollup-plugin-esbuild': '^6.2.1',
      'typescript': '~6.0.3',
    });
  }

  if (react) {
    Object.assign(devDependencies, {
      'esbuild': '^0.28.2',
      'react': react.devRange,
      'react-dom': react.devRange,
      'rollup-plugin-esbuild': '^6.2.1',
    });

    if (features.typescript) {
      devDependencies['@types/react'] = react.typesReact;
      devDependencies['@types/react-dom'] = react.typesReactDom;
    }
  }

  if (features.eslint) {
    Object.assign(devDependencies, {
      'eslint': '^10.17.0',
      'eslint-config-any': '^3.0.0-beta.3',
      'typescript': '~6.0.3',
    });
  }

  if (features.husky) {
    devDependencies.husky = '^9.1.7';
  }

  if (features.lintStaged) {
    devDependencies['lint-staged'] = '^17.6.3';
  }

  if (features.commitlint) {
    Object.assign(devDependencies, {
      '@commitlint/cli': '^21.3.0',
      '@commitlint/config-conventional': '^21.3.0',
    });
  }

  if (features.semanticRelease) {
    Object.assign(devDependencies, {
      '@semantic-release/commit-analyzer': '^14.0.0',
      '@semantic-release/github': '^12.0.11',
      '@semantic-release/npm': '^14.0.0',
      '@semantic-release/release-notes-generator': '^15.0.1',
      'conventional-changelog-conventionalcommits': '^10.4.1',
      'semantic-release': '^26.0.2',
    });
  }

  Object.assign(devDependencies, expectedRunnerDependencies(features));

  const expected: Record<string, unknown> = {
    author: '',
    description: features.typescript ? 'A TypeScript package.' : 'A JavaScript package.',
    devDependencies,
    engines: {
      bun: '>=1.1.0',
      node: '>=20.17.0',
    },
    exports: features.typescript
      ? { '.': { default: './dist/index.js', types: './dist/index.d.ts' } }
      : { '.': './dist/index.js' },
    files: ['dist'],
    license: 'MIT',
    main: './dist/index.js',
    module: './dist/index.js',
    name: 'demo',
    publishConfig: {
      access: 'public',
      provenance: true,
      tag: 'latest',
    },
    scripts,
    type: 'module',
    version: '0.1.0',
  };

  if (react) {
    expected.peerDependencies = { react: react.peerRange };
  }

  if (features.typescript) {
    expected.types = './dist/index.d.ts';
  }

  if (features.lintStaged) {
    expected['lint-staged'] = {
      '*.md': ['eslint --fix'],
      [expectedLintStagedGlob(features)]: ['eslint --fix'],
    };
  }

  return expected;
}

function expectedFileSet(features: FeatureSelections): string[] {
  const files = new Set([
    '.gitignore',
    expectedSourcePath(features),
    expectedTestPath(features),
    'LICENSE',
    'package.json',
    'README.md',
    'rollup.config.js',
  ]);

  if (features.typescript) {
    files.add('tsconfig.json');
  }

  if (features.eslint) {
    files.add('eslint.config.mjs');
  }

  switch (features.testRunner) {
    case 'bun-test':
      if (features.react && features.reactMinVersion === '16.8' && !features.typescript) {
        files.add('bunfig.toml');
      }

      break;
    case 'jest':
      files.add('jest.config.js');
      break;
    case 'node-test':
      break;
    case 'vitest':
      files.add('vitest.config.js');
      break;
  }

  if (features.husky) {
    files.add('.husky/pre-commit');
    files.add('.husky/commit-msg');
    files.add('.husky/pre-push');
  }

  if (features.commitlint) {
    files.add('.commitlintrc');
  }

  if (features.semanticRelease) {
    files.add('.releaserc');
    files.add('.github/workflows/release.yml');
  }

  return [...files].sort();
}

function fileContents(files: Map<string, string>, path: string): string {
  const contents = files.get(path);

  ok(contents !== undefined, `Expected generated file ${path}`);

  return contents;
}

function assertReadme(combination: FeatureCombination, files: Map<string, string>): void {
  const { features, packageManager } = combination;
  const readme = fileContents(files, 'README.md');
  const description = features.typescript ? 'A TypeScript package.' : 'A JavaScript package.';
  const sourcePath = expectedSourcePath(features);

  ok(readme.includes(`# demo\n\n${description}`), 'README heading or description mismatch');
  ok(readme.includes(BASE_REQUIREMENT), 'README is missing the base requirement');

  if (features.react) {
    ok(
      readme.includes(`- React ${features.reactMinVersion} or newer is a peer dependency.`),
      'README is missing the React peer requirement',
    );
  }

  ok(
    readme.includes(RUNNER_REQUIREMENTS[features.testRunner]),
    'README is missing the test-runner requirement',
  );

  if (features.react) {
    ok(readme.includes("import { SayHi } from 'demo';"), 'README is missing React usage');
  } else {
    ok(readme.includes("import { sayHi } from 'demo';"), 'README is missing vanilla usage');
  }

  const expectedScripts: Array<[string, string]> = [
    [
      'build',
      `bundle ${sourcePath} into dist/${features.typescript ? ' with type declarations' : ''}`,
    ],
  ];

  if (features.typescript) {
    expectedScripts.push(['type-check', 'type-check with tsc']);
  }

  if (features.eslint) {
    expectedScripts.push(['lint', 'lint with ESLint'], ['lint:fix', 'lint and auto-fix']);
  }

  expectedScripts.push(['test', TEST_COMMENTS[features.testRunner]]);

  if (features.testRunner !== 'jest') {
    expectedScripts.push(['test:watch', 'run tests in watch mode']);
  }

  expectedScripts.push(['test:coverage', 'run tests with coverage']);

  if (features.semanticRelease) {
    expectedScripts.push(['release', 'run semantic-release']);
  }

  expectedScripts.forEach(([name, comment]) => {
    ok(
      readme.includes(`${packageManager} run ${name} # ${comment}`),
      `README is missing script line for ${name}`,
    );
  });

  if (features.husky) {
    ok(readme.includes('## Git hooks'), 'README is missing the Git hooks section');
    ok(readme.includes(`${packageManager} install`), 'README is missing the install hint');
    ok(readme.includes(`${packageManager} run prepare`), 'README is missing the prepare hint');
    ok(readme.includes('HUSKY=0'), 'README is missing the HUSKY hint');
  }

  if (features.semanticRelease) {
    ok(readme.includes('## Releasing'), 'README is missing the Releasing section');
  }

  if (features.husky && features.semanticRelease) {
    ok(
      readme.indexOf('## Git hooks') < readme.indexOf('## Releasing'),
      'README sections are in the wrong order',
    );
  }
}

function assertHooks(combination: FeatureCombination, files: Map<string, string>): void {
  const { features, packageManager } = combination;

  if (!features.husky) {
    return;
  }

  const preCommit = fileContents(files, '.husky/pre-commit');
  const commitMsg = fileContents(files, '.husky/commit-msg');
  const prePush = fileContents(files, '.husky/pre-push');

  equal(
    preCommit,
    features.lintStaged
      ? `${expectedExec(packageManager, 'lint-staged')}\n`
      : HUSKY_PLACEHOLDERS['pre-commit'],
    'Unexpected pre-commit hook',
  );
  equal(
    commitMsg,
    features.commitlint
      ? `${expectedExec(packageManager, 'commitlint')} --edit "$1"\n`
      : HUSKY_PLACEHOLDERS['commit-msg'],
    'Unexpected commit-msg hook',
  );

  if (features.huskyQuality) {
    const lines: string[] = [];

    if (features.typescript) {
      lines.push(`${packageManager} run type-check`);
    }

    if (features.eslint) {
      lines.push(`${packageManager} run lint`);
    }

    lines.push(`${packageManager} run test`);

    equal(prePush, `${lines.join('\n')}\n`, 'Unexpected pre-push quality hook');
  } else {
    equal(prePush, HUSKY_PLACEHOLDERS['pre-push'], 'Unexpected pre-push placeholder hook');
  }
}

function assertWorkflow(combination: FeatureCombination, files: Map<string, string>): void {
  const { features, packageManager } = combination;

  if (!features.semanticRelease) {
    return;
  }

  const workflow = fileContents(files, '.github/workflows/release.yml');
  const installCommands: Record<SupportedPackageManager, string> = {
    bun: 'bun install --frozen-lockfile',
    npm: 'npm ci',
    pnpm: 'pnpm install --frozen-lockfile',
    yarn: 'yarn install --frozen-lockfile',
  };

  ok(workflow.includes('fetch-depth: 0'), 'Workflow is missing fetch-depth');
  ok(
    workflow.includes(`run: ${installCommands[packageManager]}`),
    'Workflow install command mismatch',
  );
  ok(workflow.includes(`run: ${packageManager} run build`), 'Workflow build step mismatch');
  ok(workflow.includes(`run: ${packageManager} run test`), 'Workflow test step mismatch');
  ok(workflow.includes('npm run release'), 'Workflow release step mismatch');

  equal(
    workflow.includes('HUSKY: 0'),
    features.husky,
    'Workflow HUSKY env does not match Husky selection',
  );
  equal(
    workflow.includes('oven-sh/setup-bun'),
    packageManager === 'bun',
    'Workflow Bun setup mismatch',
  );
  equal(
    workflow.includes('BUN_VERSION: latest'),
    packageManager === 'bun',
    'Workflow Bun version mismatch',
  );
  equal(
    workflow.includes('npm install -g pnpm@11'),
    packageManager === 'pnpm',
    'Workflow pnpm setup mismatch',
  );
  equal(
    workflow.includes('npm install -g yarn@1.22.22'),
    packageManager === 'yarn',
    'Workflow yarn setup mismatch',
  );
  equal(
    workflow.includes(`- run: ${packageManager} run type-check`),
    features.typescript,
    'Workflow type-check step mismatch',
  );
  equal(
    workflow.includes(`- run: ${packageManager} run lint`),
    features.eslint,
    'Workflow lint step mismatch',
  );

  const releaserc = JSON.parse(fileContents(files, '.releaserc')) as {
    branches: unknown[];
    plugins: unknown[];
  };

  ok(releaserc.branches.includes('main'), 'Releaserc is missing main branch');
  ok(releaserc.plugins.includes('@semantic-release/github'), 'Releaserc is missing GitHub plugin');
}

/**
 * Verifies every generated file and shared document for a combination.
 *
 * @param combination Feature combination.
 * @param files Generated files keyed by project-relative path.
 * @throws {AssertionError} When any generated artifact disagrees with the
 *   feature rules.
 */
export function assertGeneratedProject(
  combination: FeatureCombination,
  files: Map<string, string>,
): void {
  const { features } = combination;
  const react = features.react ? REACT_ORACLE[features.reactMinVersion] : null;
  const sourcePath = expectedSourcePath(features);
  const testPath = expectedTestPath(features);

  deepStrictEqual([...files.keys()].sort(), expectedFileSet(features), 'Unexpected file tree');

  files.forEach((contents, path) => {
    ok(!/\{\{(?:json:)?[A-Za-z]\w*\}\}/.test(contents), `Unresolved placeholder in ${path}`);
  });

  const pkg = JSON.parse(fileContents(files, 'package.json')) as Record<string, unknown>;

  deepStrictEqual(pkg, expectedPackageJson(combination), 'Unexpected package.json');

  const source = fileContents(files, sourcePath);

  ok(source.includes('export function'), 'Source file must export a function');

  if (react) {
    if (react.classic) {
      ok(
        source.includes("import React, { useMemo } from 'react';"),
        'Missing classic React import',
      );
      ok(!source.includes('// @jsxRuntime automatic'), 'Classic source must not use automatic JSX');
    } else {
      ok(source.includes('useMemo'), 'Automatic source must use hooks');
      ok(!source.includes('import React,'), 'Automatic source must not import the classic default');

      if (!features.typescript) {
        ok(source.includes('// @jsxRuntime automatic'), 'Missing automatic JSX pragma');
      }
    }

    if (features.typescript) {
      ok(source.includes('ReactElement'), 'TypeScript React source must type its JSX');
    }
  } else {
    ok(source.includes(`export function sayHi`), 'Missing vanilla sayHi source');
  }

  const testContents = fileContents(files, testPath);

  ok(
    testContents.includes(RUNNER_IMPORTS[features.testRunner]),
    'Test file imports the wrong runner',
  );
  ok(
    testContents.includes(`from '${expectedTestImport(features)}'`),
    'Test file imports the wrong source path',
  );

  if (react) {
    ok(testContents.includes('ReactDOMServer'), 'React test must render on the server');
    equal(
      testContents.includes('// @jsxRuntime automatic'),
      !react.classic,
      'Test JSX runtime pragma mismatch',
    );

    if (react.classic) {
      ok(testContents.includes("import React from 'react';"), 'Classic test must import React');
    }
  }

  const gitignore = fileContents(files, '.gitignore');
  const gitignoreLines = [
    ...BASE_GITIGNORE,
    ...(features.testRunner === 'vitest' ? ['.vitest/'] : []),
  ];

  equal(gitignore, `${gitignoreLines.join('\n')}\n`, 'Unexpected .gitignore');
  ok(
    fileContents(files, 'LICENSE').includes('MIT License')
      && fileContents(files, 'LICENSE').includes('Copyright (c) 2026 demo'),
    'Unexpected LICENSE',
  );

  assertReadme(combination, files);

  if (features.typescript) {
    const tsconfig = JSON.parse(fileContents(files, 'tsconfig.json')) as {
      compilerOptions: Record<string, unknown>;
      include: string[];
    };

    equal(tsconfig.compilerOptions.strict, true, 'tsconfig must remain strict');
    deepStrictEqual(tsconfig.compilerOptions.types, ['bun'], 'tsconfig types mismatch');
    deepStrictEqual(tsconfig.include, ['src/', 'tests/'], 'tsconfig include mismatch');
    equal(
      tsconfig.compilerOptions.jsx,
      react ? react.jsxOption : undefined,
      'tsconfig jsx mismatch',
    );
  }

  if (features.eslint) {
    ok(ESLINT_PRESETS.includes(features.eslintPreset), 'Invalid ESLint preset in combination');

    equal(
      fileContents(files, 'eslint.config.mjs'),
      `import anyConfig from 'eslint-config-any';\n\nexport default anyConfig.${features.eslintPreset}({\n  ignores: [...anyConfig.files.ignores, 'package-lock.json'],${expectedEslintExtraOptions(features)}\n});\n`,
      'Unexpected ESLint config',
    );
  }

  const rollup = fileContents(files, 'rollup.config.js');

  if (features.typescript) {
    ok(rollup.includes('rollup-plugin-dts'), 'TypeScript build must emit declarations');
    ok(rollup.includes(`input: '${sourcePath}'`), 'TypeScript build input mismatch');

    if (react) {
      ok(rollup.includes(`jsx: '${react.esbuildJsx}'`), 'TypeScript build JSX mode mismatch');

      if (react.classic) {
        ok(!rollup.includes('react/jsx-runtime'), 'Classic build must not externalize JSX runtime');
      } else {
        ok(rollup.includes('react/jsx-runtime'), 'Automatic build must externalize JSX runtime');
        ok(
          rollup.includes('react/jsx-dev-runtime'),
          'Automatic build must externalize dev runtime',
        );
      }
    } else {
      ok(rollup.includes("{ target: 'esnext' }"), 'TypeScript build options mismatch');
    }
  } else if (react) {
    ok(rollup.includes("input: 'src/index.jsx'"), 'React JavaScript build input mismatch');
    ok(rollup.includes(`jsx: '${react.esbuildJsx}'`), 'React JavaScript build JSX mode mismatch');
    ok(
      rollup.includes(
        react.classic
          ? "external: ['react']"
          : "external: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime']",
      ),
      'React JavaScript build externals mismatch',
    );
  } else {
    ok(rollup.includes("input: 'src/index.js'"), 'Vanilla build input mismatch');
    ok(!rollup.includes('esbuildPlugin'), 'Vanilla build must not use esbuild');
  }

  if (features.testRunner === 'vitest') {
    const config = fileContents(files, 'vitest.config.js');

    ok(config.includes("environment: 'node'"), 'Vitest environment mismatch');

    if (react) {
      ok(
        config.includes(`runtime: '${react.classic ? 'classic' : 'automatic'}'`),
        'Vitest JSX runtime mismatch',
      );
    } else {
      ok(!config.includes('oxc:'), 'Vanilla Vitest config must not configure JSX');
    }
  }

  if (features.testRunner === 'jest') {
    const config = fileContents(files, 'jest.config.js');

    if (react && features.typescript) {
      ok(config.includes("testEnvironment: 'jsdom'"), 'Jest React TS dom mismatch');
      ok(
        config.includes("customExportConditions: ['node', 'node-addons']"),
        'Jest React export conditions mismatch',
      );
      ok(config.includes('ts-jest'), 'Jest TypeScript transform mismatch');
      ok(
        config.includes("extensionsToTreatAsEsm: ['.ts', '.tsx']"),
        'Jest TSX extensions mismatch',
      );
    } else if (react) {
      ok(config.includes("testEnvironment: 'jsdom'"), 'Jest React dom mismatch');
      ok(
        config.includes("customExportConditions: ['node', 'node-addons']"),
        'Jest React export conditions mismatch',
      );
      ok(config.includes('babel-jest'), 'Jest JavaScript transform mismatch');
      ok(
        config.includes(`runtime: '${react.classic ? 'classic' : 'automatic'}'`),
        'Jest JSX runtime mismatch',
      );
    } else if (features.typescript) {
      ok(config.includes("testEnvironment: 'node'"), 'Jest Node environment mismatch');
      ok(config.includes('ts-jest'), 'Jest TypeScript transform mismatch');
      ok(config.includes("extensionsToTreatAsEsm: ['.ts']"), 'Jest TS extensions mismatch');
    } else {
      ok(config.includes("testEnvironment: 'node'"), 'Jest Node environment mismatch');
      ok(!config.includes('ts-jest'), 'Vanilla Jest must not use ts-jest');
      ok(!config.includes('babel-jest'), 'Vanilla Jest must not use babel-jest');
    }
  }

  if (features.testRunner === 'bun-test') {
    equal(
      files.has('bunfig.toml'),
      features.react && features.reactMinVersion === '16.8' && !features.typescript,
      'bunfig.toml presence mismatch',
    );

    if (files.has('bunfig.toml')) {
      equal(fileContents(files, 'bunfig.toml'), 'jsx = "react"\n', 'Unexpected bunfig.toml');
    }
  }

  assertHooks(combination, files);

  if (features.commitlint) {
    ok(
      fileContents(files, '.commitlintrc').includes('@commitlint/config-conventional'),
      'Commitlint config mismatch',
    );
  }

  assertWorkflow(combination, files);
}

/**
 * Verifies the user-facing output printed after scaffolding.
 *
 * @param combination Feature combination.
 * @param targetDirectory Target directory shown to the user.
 * @param output Captured output lines joined by newlines.
 */
export function assertScaffoldOutput(
  combination: FeatureCombination,
  targetDirectory: string,
  output: string,
): void {
  const { features, packageManager } = combination;
  const lines = new Set(output.split(/\r?\n/));
  const hasLine = (line: string): boolean => lines.has(`  ${line}`);

  ok(output.includes('Runtime:'), 'Output is missing the runtime line');
  ok(output.includes(`Package manager:  ${packageManager}`), 'Output package manager mismatch');
  ok(output.includes(`Target:           ${targetDirectory}`), 'Output target mismatch');
  ok(
    output.includes(`Created demo in ${targetDirectory}`),
    'Output is missing the created message',
  );
  ok(output.includes('Next steps:'), 'Output is missing next steps');
  ok(hasLine(`${packageManager} install`), 'Output is missing the install hint');
  ok(hasLine(`${packageManager} run build`), 'Output is missing the build hint');
  equal(
    hasLine(`${packageManager} run type-check`),
    features.typescript,
    'Output type-check hint mismatch',
  );
  equal(hasLine(`${packageManager} run lint`), features.eslint, 'Output lint hint mismatch');
  ok(hasLine(`${packageManager} run test`), 'Output is missing the test hint');
  equal(
    hasLine(`${packageManager} run test:watch`),
    features.testRunner !== 'jest',
    'Output test:watch hint mismatch',
  );
  ok(hasLine(`${packageManager} run test:coverage`), 'Output test:coverage hint mismatch');
  equal(
    hasLine(`${packageManager} run release`),
    features.semanticRelease,
    'Output release hint mismatch',
  );
}
