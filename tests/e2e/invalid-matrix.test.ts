import { beforeAll, describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';

import { run } from '../../src/cli';
import { createFakeCommandRunner, createFakeIO, createFakePackageRegistry } from '../helpers/fakes';
import {
  createMatrixFileSystem,
  loadTemplateSeed,
  type TemplateSeed,
} from './helpers/matrix-filesystem';
import { createMatrixDependencies } from './helpers/matrix-validation';

interface InvalidCase {
  args: readonly string[];
  id: string;
  message: string;
  mode?: 'no-yes';
  taken?: boolean;
}

const BOOLEAN_FLAGS: ReadonlyArray<readonly [string, string, string]> = [
  ['typescript', '--typescript', '--no-typescript'],
  ['react', '--react', '--no-react'],
  ['eslint', '--eslint', '--no-eslint'],
  ['husky', '--husky', '--no-husky'],
  ['semantic-release', '--semantic-release', '--no-semantic-release'],
  ['node-test', '--node-test', '--no-node-test'],
  ['bun-test', '--bun-test', '--no-bun-test'],
  ['vitest', '--vitest', '--no-vitest'],
  ['jest', '--jest', '--no-jest'],
  ['commitlint', '--commitlint', '--no-commitlint'],
  ['lint-staged', '--lint-staged', '--no-lint-staged'],
];

const RUNNER_FLAGS: ReadonlyArray<readonly [string, string]> = [
  ['Node test', '--node-test'],
  ['Bun test', '--bun-test'],
  ['Jest', '--jest'],
  ['Vitest', '--vitest'],
];

const VALUE_OPTIONS: ReadonlyArray<readonly string[]> = [
  ['--author', '-a'],
  ['--description', '-d'],
  ['--keywords', '-k'],
  ['--name', '-n'],
  ['--package-manager', '-p'],
  ['--eslint-config'],
  ['--husky-hooks'],
  ['--react-min-version'],
  ['--test-location'],
];

const NON_BUN_MANAGERS = ['npm', 'pnpm', 'yarn'] as const;
const REACT_CONFLICTING_PRESETS = [
  'next',
  'vue',
  'node',
  'browser',
  'sharedNodeAndBrowser',
] as const;
const NO_RUNNER_MESSAGE =
  'No test runner selected: --no-node-test requires --bun-test, --vitest, or --jest';

let seed: TemplateSeed;

function targetFor(id: string): string {
  return resolve('/work', 'invalid', id, 'demo');
}

function buildBooleanConflictCases(): InvalidCase[] {
  return BOOLEAN_FLAGS.map(([id, positive, negative]) => ({
    args: [positive, negative],
    id: `boolean-${id}`,
    message: `Conflicting options: ${positive} and ${negative}`,
  }));
}

function buildRunnerConflictCases(): InvalidCase[] {
  const cases: InvalidCase[] = [];

  for (let first = 0; first < RUNNER_FLAGS.length; first += 1) {
    for (let second = first + 1; second < RUNNER_FLAGS.length; second += 1) {
      const [firstName, firstFlag] = RUNNER_FLAGS[first] as readonly [string, string];
      const [secondName, secondFlag] = RUNNER_FLAGS[second] as readonly [string, string];

      cases.push({
        args: [firstFlag, secondFlag],
        id: `runners-${firstFlag.slice(2)}-${secondFlag.slice(2)}`,
        message: `Conflicting test runners: ${firstName} and ${secondName}`,
      });
    }
  }

  return cases;
}

function buildConstraintConflictCases(): InvalidCase[] {
  const cases: InvalidCase[] = [
    {
      args: ['--no-react', '--react-min-version', '18'],
      id: 'no-react-min-version',
      message: 'Conflicting options: --no-react and --react-min-version',
    },
    {
      args: ['--no-eslint', '--eslint-config', 'node'],
      id: 'no-eslint-config',
      message: 'Conflicting options: --no-eslint and --eslint-config',
    },
    {
      args: ['--no-husky', '--husky-hooks', 'quality'],
      id: 'no-husky-hooks',
      message: 'Conflicting options: --no-husky and --husky-hooks',
    },
    {
      args: ['--no-husky', '--commitlint'],
      id: 'no-husky-commitlint',
      message: 'Conflicting options: --no-husky and --commitlint',
    },
    {
      args: ['--no-husky', '--lint-staged'],
      id: 'no-husky-lint-staged',
      message: 'Conflicting options: --no-husky and --lint-staged',
    },
    {
      args: ['--no-commitlint', '--husky-hooks', 'commitlint'],
      id: 'no-commitlint-hooks',
      message: 'Conflicting options: --no-commitlint and --husky-hooks',
    },
    {
      args: ['--no-lint-staged', '--husky-hooks', 'lint-staged'],
      id: 'no-lint-staged-hooks',
      message: 'Conflicting options: --no-lint-staged and --husky-hooks',
    },
    {
      args: ['--husky', '--no-git'],
      id: 'husky-no-git',
      message: 'Conflicting options: --husky and --no-git',
    },
    {
      args: ['--husky-hooks', 'quality', '--no-git'],
      id: 'husky-hooks-no-git',
      message: 'Conflicting options: --husky and --no-git',
    },
    {
      args: ['--commitlint', '--no-git'],
      id: 'commitlint-no-git',
      message: 'Conflicting options: --commitlint and --no-git',
    },
    {
      args: ['--lint-staged', '--no-git'],
      id: 'lint-staged-no-git',
      message: 'Conflicting options: --lint-staged and --no-git',
    },
    {
      args: ['--semantic-release', '--no-git'],
      id: 'semantic-release-no-git',
      message: 'Conflicting options: --semantic-release and --no-git',
    },
    {
      args: ['--typescript', '--no-typescript', '--dry-run'],
      id: 'conflict-with-dry-run',
      message: 'Conflicting options: --typescript and --no-typescript',
    },
  ];

  REACT_CONFLICTING_PRESETS.forEach((preset) => {
    cases.push({
      args: ['--react', '--eslint-config', preset],
      id: `react-eslint-${preset}`,
      message: `Conflicting ESLint preset "${preset}" with feature "react"`,
    });
  });

  NON_BUN_MANAGERS.forEach((manager) => {
    cases.push({
      args: ['--package-manager', manager, '--bun-test'],
      id: `bun-test-${manager}`,
      message: 'Bun test requires the Bun package manager',
    });
    cases.push({
      args: ['--package-manager', manager, '--no-node-test'],
      id: `no-node-test-${manager}`,
      message: NO_RUNNER_MESSAGE,
    });
  });

  cases.push(
    {
      args: ['--no-node-test', '--no-bun-test', '--no-vitest', '--no-jest'],
      id: 'no-runners-bun',
      message: NO_RUNNER_MESSAGE,
    },
    {
      args: [
        '--package-manager',
        'npm',
        '--no-node-test',
        '--no-bun-test',
        '--no-vitest',
        '--no-jest',
      ],
      id: 'no-runners-npm',
      message: NO_RUNNER_MESSAGE,
    },
    {
      args: ['--lint-staged'],
      id: 'lint-staged-no-eslint',
      message: 'Git hook script "lint-staged" requires a linter feature (for example --eslint)',
    },
    {
      args: ['--no-eslint', '--husky-hooks', 'lint-staged'],
      id: 'lint-staged-hooks-no-eslint',
      message: 'Git hook script "lint-staged" requires a linter feature (for example --eslint)',
    },
    {
      args: ['--semantic-release'],
      id: 'semantic-release-private',
      message: 'Semantic Release requires a publishable package; "demo" is marked private',
      taken: true,
    },
    {
      args: ['--name', 'Bad Name'],
      id: 'invalid-name-characters',
      message: 'Use a lowercase npm package name, optionally scoped as @scope/name.',
    },
    {
      args: ['--name', 'a'.repeat(215)],
      id: 'invalid-name-too-long',
      message: 'Package name must be at most 214 characters.',
    },
    {
      args: [],
      id: 'non-interactive-without-yes',
      message: 'Cannot prompt in a non-interactive terminal. Pass --yes to use defaults.',
      mode: 'no-yes',
    },
  );

  return cases;
}

function buildValueErrorCases(): InvalidCase[] {
  const cases: InvalidCase[] = [];

  VALUE_OPTIONS.forEach((spellings) => {
    spellings.forEach((spelling) => {
      cases.push({
        args: [spelling],
        id: `missing-value-${spelling.replaceAll('-', '')}`,
        message: `Missing value for ${spelling}`,
      });
    });
  });

  cases.push(
    {
      args: ['--name='],
      id: 'empty-inline-name',
      message: 'Missing value for --name',
    },
    {
      args: ['--name', '--yes'],
      id: 'flag-as-name-value',
      message: 'Missing value for --name',
    },
    {
      args: ['--package-manager', 'deno'],
      id: 'invalid-package-manager',
      message: 'Unsupported package manager: deno. Use bun, npm, pnpm, or yarn.',
    },
    {
      args: ['--eslint-config', 'airbnb'],
      id: 'invalid-eslint-config',
      message:
        'Unsupported ESLint config "airbnb". Expected one of: node, browser, sharedNodeAndBrowser, react, vue, next',
    },
    {
      args: ['--husky-hooks', 'pre-commit'],
      id: 'invalid-husky-hooks',
      message:
        'Unsupported Husky hook script "pre-commit". Expected one of: lint-staged, commitlint, quality',
    },
    {
      args: ['--react-min-version', '20'],
      id: 'invalid-react-version',
      message: 'Unsupported React minimum version "20". Expected one of: 19, 18, 17, 16.8',
    },
    {
      args: ['--test-location', 'elsewhere'],
      id: 'invalid-test-location',
      message: 'Invalid test location "elsewhere"',
    },
    {
      args: ['--verbose'],
      id: 'unknown-long-option',
      message: 'Unknown argument: --verbose',
    },
    {
      args: ['-x'],
      id: 'unknown-short-option',
      message: 'Unknown argument: -x',
    },
    {
      args: ['second-directory'],
      id: 'multiple-positionals',
      message: 'Only one target directory is allowed',
    },
  );

  return cases;
}

function argsFor(testCase: InvalidCase, target: string): string[] {
  const baseArgs =
    testCase.mode === 'no-yes'
      ? [target, '--no-install', '--author', 'Test Author']
      : [target, '--yes', '--no-install', '--author', 'Test Author'];

  return [...baseArgs, ...testCase.args];
}

async function assertInvalidState(testCase: InvalidCase): Promise<void> {
  const target = targetFor(testCase.id);
  const fileSystem = createMatrixFileSystem(seed);
  const commands = createFakeCommandRunner();
  const io = createFakeIO();
  const registry = testCase.taken
    ? createFakePackageRegistry('taken')
    : createFakePackageRegistry();
  let caught: unknown;

  try {
    await run(
      argsFor(testCase, target),
      io,
      createMatrixDependencies(fileSystem, commands, registry),
    );
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(Error);
  expect((caught as Error).message).toBe(testCase.message);
  expect(fileSystem.filesWritten.size).toBe(0);
  expect(await fileSystem.exists(target)).toBe(false);
  expect(commands.calls).toEqual([]);
  expect(commands.captures).toEqual([]);
}

function registerCases(description: string, cases: readonly InvalidCase[]): void {
  describe(description, () => {
    cases.forEach((testCase) => {
      it(`rejects ${testCase.id}`, async () => {
        await assertInvalidState(testCase);
      });
    });
  });
}

beforeAll(async () => {
  seed = await loadTemplateSeed();
});

describe('invalid CLI states', () => {
  describe('when enumerating invalid states', () => {
    it('has unique case identifiers', () => {
      const cases = [
        ...buildBooleanConflictCases(),
        ...buildRunnerConflictCases(),
        ...buildConstraintConflictCases(),
        ...buildValueErrorCases(),
      ];
      const ids = cases.map((testCase) => testCase.id);

      expect(ids).toHaveLength(cases.length);
      expect(new Set(ids).size).toBe(cases.length);
      expect(cases.length).toBeGreaterThan(70);
    });
  });

  registerCases('when boolean flags conflict', buildBooleanConflictCases());
  registerCases('when test runner flags conflict', buildRunnerConflictCases());
  registerCases('when constraints conflict', buildConstraintConflictCases());
  registerCases('when option values are invalid', buildValueErrorCases());
});
