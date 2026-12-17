import { type SupportedPackageManager } from '../../../src/package-manager';
import {
  createDefaultFeatures,
  type FeatureSelections,
} from '../../../src/scaffold/features/types';
import { type FeatureCombination } from './combinations';

export interface GoldenTestCase {
  combination: FeatureCombination;
  id: string;
}

function goldenCase(
  id: string,
  packageManager: SupportedPackageManager,
  git: boolean,
  overrides: Partial<FeatureSelections>,
): GoldenTestCase {
  const features: FeatureSelections = {
    ...createDefaultFeatures(packageManager),
    ...overrides,
  };

  return {
    combination: { features, git, id, packageManager },
    id,
  };
}

/**
 * Canonical feature combinations whose complete generated projects are kept as
 * golden fixtures.
 *
 * Together they cover every package manager, test runner, test placement,
 * ESLint preset, JavaScript/TypeScript, React classic/automatic, Husky hook
 * combination, Git toggling, and Semantic Release across all package managers.
 */
export const GOLDEN_CASES: readonly GoldenTestCase[] = [
  goldenCase('vanilla-node-test-npm', 'npm', true, {
    eslint: true,
    eslintPreset: 'node',
    testRunner: 'node-test',
    testLocation: 'tests',
  }),
  goldenCase('typescript-vitest-colocated-pnpm', 'pnpm', false, {
    eslint: true,
    eslintPreset: 'browser',
    testRunner: 'vitest',
    testLocation: 'colocated',
    typescript: true,
  }),
  goldenCase('react-classic-bun-test-bun', 'bun', true, {
    commitlint: true,
    eslint: true,
    eslintPreset: 'react',
    husky: true,
    huskyQuality: true,
    lintStaged: true,
    react: true,
    reactMinVersion: '16.8',
    semanticRelease: true,
    testRunner: 'bun-test',
    testLocation: 'src-tests',
  }),
  goldenCase('react-automatic-ts-jest-npm', 'npm', true, {
    commitlint: true,
    eslint: true,
    eslintPreset: 'react',
    husky: true,
    huskyQuality: true,
    react: true,
    reactMinVersion: '19',
    semanticRelease: true,
    testRunner: 'jest',
    testLocation: 'tests',
    typescript: true,
  }),
  goldenCase('vanilla-jest-colocated-yarn', 'yarn', false, {
    eslint: true,
    eslintPreset: 'sharedNodeAndBrowser',
    testRunner: 'jest',
    testLocation: 'colocated',
  }),
  goldenCase('typescript-node-test-src-tests-pnpm', 'pnpm', true, {
    eslint: true,
    eslintPreset: 'node',
    husky: true,
    huskyQuality: true,
    semanticRelease: true,
    testRunner: 'node-test',
    testLocation: 'src-tests',
    typescript: true,
  }),
  goldenCase('typescript-react-classic-vitest-tests-yarn', 'yarn', true, {
    eslint: true,
    eslintPreset: 'react',
    husky: true,
    lintStaged: true,
    react: true,
    reactMinVersion: '16.8',
    testRunner: 'vitest',
    testLocation: 'tests',
    typescript: true,
  }),
  goldenCase('react-automatic-js-bun-test-colocated-bun', 'bun', true, {
    eslint: true,
    eslintPreset: 'react',
    react: true,
    reactMinVersion: '18',
    testRunner: 'bun-test',
    testLocation: 'colocated',
  }),
  goldenCase('vanilla-vitest-src-tests-npm-vue', 'npm', false, {
    eslint: true,
    eslintPreset: 'vue',
    testRunner: 'vitest',
    testLocation: 'src-tests',
  }),
  goldenCase('typescript-react-automatic-jest-src-tests-bun', 'bun', true, {
    eslint: true,
    eslintPreset: 'react',
    husky: true,
    react: true,
    reactMinVersion: '19',
    semanticRelease: true,
    testRunner: 'jest',
    testLocation: 'src-tests',
    typescript: true,
  }),
  goldenCase('typescript-next-node-test-colocated-yarn', 'yarn', true, {
    eslint: true,
    eslintPreset: 'next',
    semanticRelease: true,
    testRunner: 'node-test',
    testLocation: 'colocated',
    typescript: true,
  }),
  goldenCase('vanilla-bun-test-bun', 'bun', false, {
    testRunner: 'bun-test',
    testLocation: 'tests',
  }),
];
