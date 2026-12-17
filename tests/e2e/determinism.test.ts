import { beforeAll, describe, expect, it } from 'bun:test';

import { type CliSnapshot, runCliSnapshot } from './helpers/cli-snapshot';
import {
  buildCliArguments,
  type FeatureCombination,
  matrixTargetDirectory,
} from './helpers/combinations';
import { GOLDEN_CASES, type GoldenTestCase } from './helpers/golden-cases';
import { loadTemplateSeed, type TemplateSeed } from './helpers/matrix-filesystem';

const VALUE_FLAGS = new Set([
  '--author',
  '--description',
  '--eslint-config',
  '--husky-hooks',
  '--keywords',
  '--name',
  '--package-manager',
  '--react-min-version',
  '--test-location',
  '-a',
  '-d',
  '-k',
  '-n',
  '-p',
]);

const SHORT_FLAGS: Readonly<Record<string, string>> = {
  '--author': '-a',
  '--description': '-d',
  '--keywords': '-k',
  '--name': '-n',
  '--package-manager': '-p',
  '--yes': '-y',
};

const RUNNER_NEGATIVES: ReadonlyArray<readonly [string, string]> = [
  ['node-test', '--no-node-test'],
  ['bun-test', '--no-bun-test'],
  ['vitest', '--no-vitest'],
  ['jest', '--no-jest'],
];

let seed: TemplateSeed;

function splitArguments(args: readonly string[]): {
  groups: string[][];
  target: string;
} {
  const [target, ...rest] = args;

  if (target === undefined) {
    throw new Error('CLI arguments must start with the target directory');
  }

  const groups: string[][] = [];

  for (let index = 0; index < rest.length;) {
    const argument = rest[index] as string;

    if (VALUE_FLAGS.has(argument)) {
      groups.push([argument, rest[index + 1] as string]);
      index += 2;
    } else {
      groups.push([argument]);
      index += 1;
    }
  }

  return { groups, target };
}

function inlineValueArguments(args: readonly string[]): string[] {
  const { groups, target } = splitArguments(args);

  return [
    target,
    ...groups.map(([flag, value]) => (value === undefined ? (flag as string) : `${flag}=${value}`)),
  ];
}

function shortFlagArguments(args: readonly string[]): string[] {
  const { groups, target } = splitArguments(args);

  return [
    target,
    ...groups.flatMap(([flag, value]) => {
      const short = SHORT_FLAGS[flag as string] ?? (flag as string);

      return value === undefined ? [short] : [short, value];
    }),
  ];
}

function reorderedArguments(args: readonly string[]): string[] {
  const { groups, target } = splitArguments(args);

  return [target, ...[...groups].reverse().flat()];
}

function targetLastArguments(args: readonly string[]): string[] {
  const { groups, target } = splitArguments(args);

  return [...groups.flat(), target];
}

function explicitNegativeArguments(combination: FeatureCombination, target: string): string[] {
  const { features } = combination;
  const args = [...buildCliArguments(combination, target)];

  if (!features.typescript) {
    args.push('--no-typescript');
  }

  if (!features.react) {
    args.push('--no-react');
  }

  if (!features.eslint) {
    args.push('--no-eslint');
  }

  if (!features.husky) {
    args.push('--no-husky');
  }

  if (!features.semanticRelease) {
    args.push('--no-semantic-release');
  }

  if (!features.commitlint) {
    args.push('--no-commitlint');
  }

  if (!features.lintStaged) {
    args.push('--no-lint-staged');
  }

  RUNNER_NEGATIVES.forEach(([runner, flag]) => {
    if (runner !== features.testRunner) {
      args.push(flag);
    }
  });

  return args;
}

function serialize(snapshot: CliSnapshot): {
  files: Array<[string, string]>;
} & Omit<CliSnapshot, 'files'> {
  return { ...snapshot, files: [...snapshot.files.entries()] };
}

beforeAll(async () => {
  seed = await loadTemplateSeed();
});

describe('determinism and flag equivalence', () => {
  describe('when scaffolding the same combination twice', () => {
    GOLDEN_CASES.forEach((testCase: GoldenTestCase) => {
      it(`produces identical results for ${testCase.id}`, async () => {
        const target = matrixTargetDirectory(testCase.combination, 'apply');
        const args = buildCliArguments(testCase.combination, target);
        const first = await runCliSnapshot(args, target, seed);
        const second = await runCliSnapshot(args, target, seed);

        expect(second).toEqual(first);
        expect(first.promptMessages).toEqual([]);
        expect(first.warnings).toEqual([]);
      });
    });
  });

  describe('when equivalent flag spellings and orders are used', () => {
    GOLDEN_CASES.forEach((testCase: GoldenTestCase) => {
      it(`produces the same project for ${testCase.id}`, async () => {
        const target = matrixTargetDirectory(testCase.combination, 'apply');
        const canonicalArgs = buildCliArguments(testCase.combination, target);
        const canonical = await runCliSnapshot(canonicalArgs, target, seed);
        const variants: Array<{ args: string[]; name: string }> = [
          { args: inlineValueArguments(canonicalArgs), name: 'inline values' },
          { args: shortFlagArguments(canonicalArgs), name: 'short flags' },
          { args: reorderedArguments(canonicalArgs), name: 'reordered flags' },
          { args: targetLastArguments(canonicalArgs), name: 'target last' },
          {
            args: explicitNegativeArguments(testCase.combination, target),
            name: 'explicit negatives',
          },
        ];

        for (const variant of variants) {
          const actual = await runCliSnapshot(variant.args, target, seed);

          expect({ name: variant.name, snapshot: serialize(actual) }).toEqual({
            name: variant.name,
            snapshot: serialize(canonical),
          });
        }
      });
    });
  });
});
