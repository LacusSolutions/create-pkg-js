import {
  type EslintPreset,
  HUSKY_HOOK_PRESETS,
  type HuskyHookPreset,
  type ReactMinVersion,
  type TestLocation,
  type TestRunner,
} from './types';

export interface FeatureMetadata {
  category?: string;
  description: string;
  label: string;
  requires?: readonly string[];
}

export interface CategoryDefinition {
  description: string;
  id: string;
  label: string;
  members: readonly string[];
  parent?: string;
  presence: 'optional' | 'required';
}

export interface CategoryGroup {
  description: string;
  id: string;
  label: string;
}

export const CATEGORY_GROUPS: readonly CategoryGroup[] = [
  {
    description: 'Git hooks and automated release tooling for the repository.',
    id: 'git-workflow',
    label: 'Git workflow',
  },
];

export const CATEGORIES: readonly CategoryDefinition[] = [
  {
    description: 'Static types for source and tests.',
    id: 'type-safety',
    label: 'Type safety',
    members: ['typescript'],
    presence: 'optional',
  },
  {
    description: 'UI framework used by the package.',
    id: 'framework',
    label: 'Framework',
    members: ['react'],
    presence: 'optional',
  },
  {
    description: 'Lint and formatting configuration.',
    id: 'linting',
    label: 'Linting',
    members: ['eslint'],
    presence: 'optional',
  },
  {
    description: "How the generated package's tests are run.",
    id: 'unit-testing',
    label: 'Unit testing',
    members: ['node-test', 'bun-test', 'vitest', 'jest'],
    presence: 'required',
  },
  {
    description: 'Git hook management for the repository.',
    id: 'git-hooks',
    label: 'Git hooks',
    members: ['husky'],
    parent: 'git-workflow',
    presence: 'optional',
  },
  {
    description: 'How the package version is calculated and published from Git history.',
    id: 'versioning',
    label: 'Versioning',
    members: ['semantic-release'],
    parent: 'git-workflow',
    presence: 'optional',
  },
];

export const FEATURES: Readonly<Record<string, FeatureMetadata>> = {
  'commitlint': {
    description: 'Validate commit messages with Commitlint',
    label: 'Commitlint',
    requires: ['husky'],
  },
  'eslint': {
    category: 'linting',
    description: 'Lint and format the package with ESLint',
    label: 'ESLint',
  },
  'husky': {
    category: 'git-hooks',
    description: 'Manage Git hooks with Husky',
    label: 'Husky',
    requires: ['git'],
  },
  'lint-staged': {
    description: 'Lint staged files with lint-staged',
    label: 'lint-staged',
    requires: ['husky', 'linter'],
  },
  'bun-test': {
    category: 'unit-testing',
    description: 'Run tests with Bun test',
    label: 'Bun test',
  },
  'jest': {
    category: 'unit-testing',
    description: 'Run tests with Jest',
    label: 'Jest',
  },
  'node-test': {
    category: 'unit-testing',
    description: "Run tests with Node.js's built-in test runner",
    label: 'Node.js test',
  },
  'react': {
    category: 'framework',
    description: 'Build a React component library with JSX',
    label: 'React',
  },
  'semantic-release': {
    category: 'versioning',
    description: 'Automate releases from Conventional Commits',
    label: 'Semantic Release',
    requires: ['git', 'publishable'],
  },
  'typescript': {
    category: 'type-safety',
    description: 'Use TypeScript for source, tests, and declarations',
    label: 'TypeScript',
  },
  'vitest': {
    category: 'unit-testing',
    description: 'Run tests with Vitest',
    label: 'Vitest',
  },
};

/**
 * Parses and validates a comma-separated list of Husky hook presets.
 *
 * @param value Raw flag value.
 * @returns Trimmed, deduplicated presets.
 * @throws {Error} When a token is not a supported hook preset.
 */
export function parseHuskyHooksList(value: string): HuskyHookPreset[] {
  const seen = new Set<HuskyHookPreset>();
  const hooks: HuskyHookPreset[] = [];

  value
    .split(',')
    .map((token) => token.trim())
    .filter((token) => token.length > 0)
    .forEach((token) => {
      if (!(HUSKY_HOOK_PRESETS as readonly string[]).includes(token)) {
        throw new Error(
          `Unsupported Husky hook script "${token}". Expected one of: lint-staged, commitlint, quality`,
        );
      }

      const hook = token as HuskyHookPreset;

      if (!seen.has(hook)) {
        seen.add(hook);
        hooks.push(hook);
      }
    });

  return hooks;
}

export const ESLINT_PRESET_CHOICES: ReadonlyArray<{
  description: string;
  name: string;
  value: EslintPreset;
}> = [
  { description: 'Node.js runtime globals', name: 'Node.js', value: 'node' },
  { description: 'Browser globals', name: 'Browser', value: 'browser' },
  {
    description: 'Browser and Node.js globals',
    name: 'Node.js and browser',
    value: 'sharedNodeAndBrowser',
  },
  { description: 'React, hooks, and JSX rules', name: 'React', value: 'react' },
  { description: 'Vue 3 rules', name: 'Vue', value: 'vue' },
  { description: 'Next.js and React rules', name: 'Next.js', value: 'next' },
];

export const REACT_MIN_VERSION_CHOICES: ReadonlyArray<{
  description: string;
  name: string;
  value: ReactMinVersion;
}> = [
  { description: 'Current major', name: 'React 19', value: '19' },
  { description: 'React 18', name: 'React 18', value: '18' },
  { description: 'React 17', name: 'React 17', value: '17' },
  { description: 'Hooks-era React 16', name: 'React 16.8 (Hooks)', value: '16.8' },
];

export const TEST_RUNNER_LABELS: Readonly<Record<TestRunner, string>> = {
  'bun-test': 'Bun test',
  'jest': 'Jest',
  'node-test': 'Node.js test',
  'vitest': 'Vitest',
};

export const TEST_RUNNER_CONFLICT_NAMES: Readonly<Record<TestRunner, string>> = {
  'bun-test': 'Bun test',
  'jest': 'Jest',
  'node-test': 'Node test',
  'vitest': 'Vitest',
};

export const TEST_LOCATION_CHOICES: ReadonlyArray<{
  description: string;
  name: string;
  value: TestLocation;
}> = [
  {
    description: 'Test files under tests/ at the project root',
    name: 'Tests/ directory',
    value: 'tests',
  },
  {
    description: 'Test files beside source files, e.g. src/foo.test.ts',
    name: 'Beside source files',
    value: 'colocated',
  },
  {
    description: 'Test files under src/__tests__/',
    name: 'src/__tests__/ directory',
    value: 'src-tests',
  },
];

export const HUSKY_HOOK_CHOICES: ReadonlyArray<{
  description: string;
  name: string;
  value: HuskyHookPreset;
}> = [
  {
    description: 'Validate commit messages with Commitlint',
    name: 'Validate commit messages with Commitlint',
    value: 'commitlint',
  },
  {
    description: 'Lint staged files with lint-staged',
    name: 'Lint staged files with lint-staged',
    value: 'lint-staged',
  },
  {
    description: 'Run type-check, lint, and test before pushing',
    name: 'Run quality checks before pushing',
    value: 'quality',
  },
];

/**
 * Finds a category definition by id.
 *
 * @param id Category id.
 * @returns The category, or `undefined` when unknown.
 */
export function findCategory(id: string): CategoryDefinition | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

/**
 * Lists categories in a group, preserving catalog order.
 *
 * @param groupId Parent group id.
 * @returns Categories that belong to the group.
 */
export function categoriesInGroup(groupId: string): CategoryDefinition[] {
  return CATEGORIES.filter((category) => category.parent === groupId);
}

const REACT_MATRIX = {
  '16.8': {
    classic: true,
    devRange: '^16.8.0',
    peerRange: '^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0',
    typesReact: '^16.14.72',
    typesReactDom: '^16.9.25',
  },
  '17': {
    classic: false,
    devRange: '^17.0.0',
    peerRange: '^17.0.0 || ^18.0.0 || ^19.0.0',
    typesReact: '^17.0.95',
    typesReactDom: '^17.0.26',
  },
  '18': {
    classic: false,
    devRange: '^18.0.0',
    peerRange: '^18.0.0 || ^19.0.0',
    typesReact: '^18.3.33',
    typesReactDom: '^18.3.7',
  },
  '19': {
    classic: false,
    devRange: '^19.0.0',
    peerRange: '^19.0.0',
    typesReact: '^19.3.4',
    typesReactDom: '^19.3.0',
  },
} as const satisfies Record<
  ReactMinVersion,
  {
    classic: boolean;
    devRange: string;
    peerRange: string;
    typesReact: string;
    typesReactDom: string;
  }
>;

/**
 * Resolves the dependency and JSX settings for a React minimum version.
 *
 * @param version Minimum supported React version.
 * @returns Ranges and runtime mode for that version.
 */
export function reactVersionSettings(version: ReactMinVersion): {
  classic: boolean;
  devRange: string;
  esbuildJsx: 'automatic' | 'transform';
  externals: readonly string[];
  jsxOption: 'react-jsx' | 'react';
  peerRange: string;
  typesReact: string;
  typesReactDom: string;
} {
  const settings = REACT_MATRIX[version];

  return {
    ...settings,
    esbuildJsx: settings.classic ? 'transform' : 'automatic',
    externals: settings.classic
      ? ['react']
      : ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    jsxOption: settings.classic ? 'react' : 'react-jsx',
  };
}
