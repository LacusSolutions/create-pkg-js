export const ESLINT_PRESETS = [
  'node',
  'browser',
  'sharedNodeAndBrowser',
  'react',
  'vue',
  'next',
] as const;

export type EslintPreset = (typeof ESLINT_PRESETS)[number];

export const REACT_MIN_VERSIONS = ['19', '18', '17', '16.8'] as const;

export type ReactMinVersion = (typeof REACT_MIN_VERSIONS)[number];

export const TEST_RUNNERS = ['node-test', 'bun-test', 'vitest', 'jest'] as const;

export type TestRunner = (typeof TEST_RUNNERS)[number];

export const TEST_LOCATIONS = ['tests', 'colocated', 'src-tests'] as const;

export type TestLocation = (typeof TEST_LOCATIONS)[number];

export const HUSKY_HOOK_PRESETS = ['commitlint', 'lint-staged', 'quality'] as const;

export type HuskyHookPreset = (typeof HUSKY_HOOK_PRESETS)[number];

/**
 * Resolved selections for every composable tool setup.
 */
export interface FeatureSelections {
  commitlint: boolean;
  eslint: boolean;
  eslintPreset: EslintPreset;
  husky: boolean;
  huskyQuality: boolean;
  lintStaged: boolean;
  react: boolean;
  reactMinVersion: ReactMinVersion;
  semanticRelease: boolean;
  testLocation: TestLocation;
  testRunner: TestRunner;
  typescript: boolean;
}

/**
 * Builds the feature selections used when no options are enabled.
 *
 * The test runner is derived from the package manager: Bun projects default to
 * Bun test and every other manager defaults to Node's built-in runner.
 *
 * @param packageManager Resolved package manager.
 * @returns Default feature selections.
 */
export function createDefaultFeatures(
  packageManager: 'bun' | 'npm' | 'pnpm' | 'yarn',
): FeatureSelections {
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
    testRunner: packageManager === 'bun' ? 'bun-test' : 'node-test',
    typescript: false,
  };
}
