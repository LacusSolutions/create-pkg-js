import { resolve } from 'node:path';

import {
  SUPPORTED_PACKAGE_MANAGERS,
  type SupportedPackageManager,
} from '../../../src/package-manager';
import {
  ESLINT_PRESETS,
  type EslintPreset,
  type FeatureSelections,
  HUSKY_HOOK_PRESETS,
  type HuskyHookPreset,
  REACT_MIN_VERSIONS,
  type ReactMinVersion,
  TEST_LOCATIONS,
  TEST_RUNNERS,
  type TestRunner,
} from '../../../src/scaffold/features/types';
import { type FakeIOOptions } from '../../helpers/fakes';

export type MatrixMode = 'apply' | 'cli' | 'dry-run' | 'golden' | 'interactive';

export interface FeatureCombination {
  features: FeatureSelections;
  git: boolean;
  id: string;
  packageManager: SupportedPackageManager;
}

interface HookSelection {
  commitlint: boolean;
  husky: boolean;
  huskyQuality: boolean;
  lintStaged: boolean;
}

interface EslintSelection {
  eslint: boolean;
  eslintPreset: EslintPreset;
}

const NO_HUSKY: HookSelection = {
  commitlint: false,
  husky: false,
  huskyQuality: false,
  lintStaged: false,
};

const TEST_RUNNER_FLAGS: Readonly<Record<TestRunner, string>> = {
  'bun-test': '--bun-test',
  'jest': '--jest',
  'node-test': '--node-test',
  'vitest': '--vitest',
};

const MATRIX_PACKAGE_NAME = 'demo';

/**
 * Builds every valid feature selection in the catalog.
 *
 * The matrix crosses TypeScript, React (and minimum versions), ESLint (and
 * presets), test runner and location, Git initialization, Husky hook presets,
 * Semantic Release, and package managers, while excluding impossible states
 * such as Bun test outside Bun or lint-staged without ESLint.
 *
 * @returns Valid feature combinations with stable identifiers.
 */
export function generateFeatureCombinations(): FeatureCombination[] {
  const combinations: FeatureCombination[] = [];

  SUPPORTED_PACKAGE_MANAGERS.forEach((packageManager) => {
    [false, true].forEach((typescript) => {
      const reactChoices: Array<{ react: boolean; reactMinVersion: ReactMinVersion }> = [
        { react: false, reactMinVersion: '19' },
        ...REACT_MIN_VERSIONS.map((reactMinVersion) => ({ react: true, reactMinVersion })),
      ];

      reactChoices.forEach(({ react, reactMinVersion }) => {
        const eslintChoices: EslintSelection[] = react
          ? [
              { eslint: false, eslintPreset: 'node' },
              { eslint: true, eslintPreset: 'react' },
            ]
          : [
              { eslint: false, eslintPreset: 'node' },
              ...ESLINT_PRESETS.map((eslintPreset) => ({ eslint: true, eslintPreset })),
            ];

        eslintChoices.forEach(({ eslint, eslintPreset }) => {
          TEST_RUNNERS.filter(
            (runner) => runner !== 'bun-test' || packageManager === 'bun',
          ).forEach((testRunner) => {
            TEST_LOCATIONS.forEach((testLocation) => {
              [false, true].forEach((git) => {
                const hookChoices = buildHookSelections(git, eslint);

                hookChoices.forEach((hooks) => {
                  [false, true]
                    .filter((semanticRelease) => !semanticRelease || git)
                    .forEach((semanticRelease) => {
                      const features: FeatureSelections = {
                        commitlint: hooks.commitlint,
                        eslint,
                        eslintPreset,
                        husky: hooks.husky,
                        huskyQuality: hooks.huskyQuality,
                        lintStaged: hooks.lintStaged,
                        react,
                        reactMinVersion,
                        semanticRelease,
                        testLocation,
                        testRunner,
                        typescript,
                      };

                      combinations.push({
                        features,
                        git,
                        id: combinationId(packageManager, git, features),
                        packageManager,
                      });
                    });
                });
              });
            });
          });
        });
      });
    });
  });

  return combinations;
}

/**
 * Builds the feature-presence matrix with default option values.
 *
 * The subset keeps every feature-presence combination while collapsing React
 * versions, ESLint presets, and test placements to their defaults, giving a
 * reduced matrix for checks that do not depend on those variants.
 *
 * @returns Valid feature combinations with default variant values.
 */
export function generateFeaturePresenceCombinations(): FeatureCombination[] {
  return generateFeatureCombinations().filter(({ features }) => {
    const defaultReactVersion = !features.react || features.reactMinVersion === '19';
    const defaultEslintPreset =
      !features.eslint || features.eslintPreset === (features.react ? 'react' : 'node');

    return defaultReactVersion && defaultEslintPreset && features.testLocation === 'tests';
  });
}

/**
 * Builds every valid Husky hook combination for a Git/linter context.
 *
 * @param git Whether Git is initialized.
 * @param eslint Whether ESLint is enabled.
 * @returns Valid hook selections, including Husky disabled.
 */
function buildHookSelections(git: boolean, eslint: boolean): HookSelection[] {
  if (!git) {
    return [NO_HUSKY];
  }

  const selections: HookSelection[] = [NO_HUSKY];

  [false, true].forEach((commitlint) => {
    [false, true]
      .filter((lintStaged) => !lintStaged || eslint)
      .forEach((lintStaged) => {
        [false, true].forEach((huskyQuality) => {
          selections.push({
            commitlint,
            husky: true,
            huskyQuality,
            lintStaged,
          });
        });
      });
  });

  return selections;
}

/**
 * Encodes a feature selection into a filesystem-safe stable identifier.
 *
 * @param packageManager Selected package manager.
 * @param git Whether Git is initialized.
 * @param features Resolved feature selections.
 * @returns Unique lookup identifier.
 */
function combinationId(
  packageManager: SupportedPackageManager,
  git: boolean,
  features: FeatureSelections,
): string {
  const hooks = selectedHooks(features);

  return [
    packageManager,
    features.typescript ? 'ts' : 'js',
    features.react ? `react-${features.reactMinVersion.replace('.', '_')}` : 'no-react',
    features.eslint ? `eslint-${features.eslintPreset}` : 'no-eslint',
    features.testRunner,
    features.testLocation,
    git ? 'git' : 'no-git',
    features.husky ? `husky-${hooks.length > 0 ? hooks.join('_') : 'none'}` : 'no-husky',
    features.semanticRelease ? 'semantic' : 'no-semantic',
  ].join('__');
}

/**
 * Lists the selected Husky hook presets in catalog order.
 *
 * @param features Feature selections.
 * @returns Selected hook presets.
 */
export function selectedHooks(features: FeatureSelections): HuskyHookPreset[] {
  return HUSKY_HOOK_PRESETS.filter((hook) => {
    switch (hook) {
      case 'commitlint':
        return features.commitlint;
      case 'lint-staged':
        return features.lintStaged;
      case 'quality':
        return features.huskyQuality;
    }
  });
}

/**
 * Resolves the target directory used by the in-memory matrix run.
 *
 * @param combination Feature combination.
 * @param mode Invocation mode.
 * @returns Absolute virtual path.
 */
export function matrixTargetDirectory(combination: FeatureCombination, mode: MatrixMode): string {
  return resolve('/work', mode, combination.id, MATRIX_PACKAGE_NAME);
}

/**
 * Builds the flag-driven CLI argv for a feature combination.
 *
 * @param combination Feature combination.
 * @param targetDirectory Target directory.
 * @returns Arguments after the executable.
 */
export function buildCliArguments(
  combination: FeatureCombination,
  targetDirectory: string,
): string[] {
  const { features, git, packageManager } = combination;
  const args = [targetDirectory, '--yes', '--no-install'];

  if (!git) {
    args.push('--no-git');
  }

  if (features.typescript) {
    args.push('--typescript');
  }

  if (features.react) {
    args.push('--react', '--react-min-version', features.reactMinVersion);
  }

  if (features.eslint) {
    if (features.react) {
      args.push('--eslint');
    } else {
      args.push('--eslint-config', features.eslintPreset);
    }
  }

  args.push('--package-manager', packageManager);
  args.push(TEST_RUNNER_FLAGS[features.testRunner]);
  args.push('--test-location', features.testLocation);

  if (features.husky) {
    const hooks = selectedHooks(features);

    if (hooks.length === 0) {
      args.push('--husky');
    } else {
      args.push('--husky-hooks', hooks.join(','));
    }
  }

  if (features.semanticRelease) {
    args.push('--semantic-release');
  }

  return args;
}

/**
 * Builds the fake prompt answers that reproduce a combination interactively.
 *
 * Metadata prompts use their defaults, matching `--yes` values, while every
 * feature prompt receives the option selected by the combination.
 *
 * @param combination Feature combination.
 * @returns Queued fake I/O answers.
 */
export function buildInteractiveAnswers(combination: FeatureCombination): FakeIOOptions {
  const { features, git, packageManager } = combination;
  const confirmAnswers: boolean[] = [features.typescript, features.react, features.eslint, git];

  const selectAnswers: string[] = [];

  if (features.react) {
    selectAnswers.push(features.reactMinVersion);
  }

  if (features.eslint && !features.react) {
    selectAnswers.push(features.eslintPreset);
  }

  selectAnswers.push(packageManager, features.testRunner, features.testLocation);

  if (git) {
    confirmAnswers.push(features.husky);
  }

  if (git) {
    confirmAnswers.push(features.semanticRelease);
  }

  confirmAnswers.push(false);

  return {
    confirmAnswers,
    isInteractive: true,
    multiSelectAnswers: features.husky ? [selectedHooks(features)] : [],
    selectAnswers,
    textAnswers: [],
  };
}

/**
 * Counts the prompts raised by a fully interactive run.
 *
 * @param combination Feature combination.
 * @returns Expected number of prompt messages.
 */
export function expectedInteractivePromptCount(combination: FeatureCombination): number {
  const { features, git } = combination;
  let count = 12;

  if (features.react) {
    count += 1;
  }

  if (features.eslint && !features.react) {
    count += 1;
  }

  if (git) {
    count += 2;

    if (features.husky) {
      count += 1;
    }
  }

  return count;
}
