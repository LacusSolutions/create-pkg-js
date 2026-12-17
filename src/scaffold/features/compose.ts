import { type PackageConfig } from '../config';
import { isSafeRelativePath } from '../paths';
import { renderTemplate } from '../render';
import { type LoadedTemplate } from '../template';
import { reactVersionSettings } from './catalog';
import { GIT_HOOK_NAMES, type GitHookContribution, mergeGitHooks } from './git-hooks';
import { buildTestRunnerContribution } from './test-runners';
import { type FeatureSelections, type HuskyHookPreset } from './types';

export type FeatureTemplateMap = Readonly<Record<string, string>>;

export interface PlannedFile {
  contents: string;
  path: string;
}

type JsonObject = Record<string, unknown>;

export const BASE_REQUIREMENT = '- Node.js 20.17 or newer, or Bun 1.1 or newer.';

export const DEFAULT_VANILLA_USAGE = [
  '```javascript',
  "import { sayHi } from '{{packageName}}';",
  '',
  "console.log(sayHi('Ada'));",
  '```',
].join('\n');

const SCRIPT_COMMENTS: Readonly<Record<string, string>> = {
  'build': 'bundle the source into dist/',
  'lint:fix': 'lint and auto-fix',
  'lint': 'lint with ESLint',
  'release': 'run semantic-release',
  'test': 'run the tests',
  'test:coverage': 'run tests with coverage',
  'test:watch': 'run tests in watch mode',
  'type-check': 'type-check with tsc',
};

const SCRIPT_ORDER = [
  'build',
  'type-check',
  'lint',
  'lint:fix',
  'test',
  'test:watch',
  'test:coverage',
  'release',
];

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function objectField(target: JsonObject, key: string): JsonObject {
  const existing = target[key];

  if (existing === undefined) {
    target[key] = {};

    return target[key] as JsonObject;
  }

  if (!isJsonObject(existing)) {
    throw new Error(`Invalid package.json field "${key}"`);
  }

  return existing;
}

function addDependencies(
  pkg: JsonObject,
  field: 'dependencies' | 'devDependencies' | 'peerDependencies',
  entries: Readonly<Record<string, string>>,
): void {
  const target = objectField(pkg, field);
  const label = field === 'peerDependencies' ? 'peer dependency' : 'dependency';

  Object.entries(entries).forEach(([name, range]) => {
    if (target[name] !== undefined && target[name] !== range) {
      throw new Error(`Conflicting ${label} "${name}"`);
    }

    target[name] = range;
  });
}

function addScripts(pkg: JsonObject, scripts: Readonly<Record<string, string>>): void {
  const target = objectField(pkg, 'scripts');

  Object.entries(scripts).forEach(([name, command]) => {
    if (target[name] !== undefined && target[name] !== command) {
      throw new Error(`Conflicting package.json field "scripts.${name}"`);
    }

    target[name] = command;
  });
}

function setPackageField(pkg: JsonObject, key: string, value: unknown): void {
  const existing = pkg[key];

  if (existing !== undefined && JSON.stringify(existing) !== JSON.stringify(value)) {
    throw new Error(`Conflicting package.json field "${key}"`);
  }

  pkg[key] = value;
}

function addTypesExports(pkg: JsonObject): void {
  const exportsField = objectField(pkg, 'exports');
  const root = exportsField['.'];

  if (typeof root === 'string') {
    exportsField['.'] = { types: './dist/index.d.ts', default: root };

    return;
  }

  if (isJsonObject(root)) {
    if (root.types !== undefined && root.types !== './dist/index.d.ts') {
      throw new Error('Conflicting package.json field "exports"');
    }

    if (root.default !== undefined && root.default !== './dist/index.js') {
      throw new Error('Conflicting package.json field "exports"');
    }

    exportsField['.'] = { types: './dist/index.d.ts', default: './dist/index.js', ...root };

    return;
  }

  throw new Error('Invalid package.json field "exports"');
}

function mergeGitignore(base: string, entries: readonly string[]): string {
  const lines = base.replace(/\r\n/g, '\n').split('\n');

  if (lines.at(-1) === '') {
    lines.pop();
  }

  entries.forEach((entry) => {
    if (!lines.includes(entry)) {
      lines.push(entry);
    }
  });

  return `${lines.join('\n')}\n`;
}

function requireTemplate(templates: FeatureTemplateMap, key: string): string {
  const contents = templates[key];

  if (contents === undefined) {
    throw new Error(`Feature template not found: ${key}`);
  }

  return contents;
}

function assertSafeTarget(target: string): void {
  if (!isSafeRelativePath(target)) {
    throw new Error(`Unsafe template target: ${target}`);
  }
}

function packageManagerExec(
  packageManager: PackageConfig['packageManager'],
  binary: string,
): string {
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

function lintStagedGlobs(selections: FeatureSelections): string {
  const extensions = ['js', 'cjs', 'mjs'];

  if (selections.react) {
    extensions.push('jsx');
  }

  if (selections.typescript) {
    extensions.push('ts', 'mts');
  }

  if (selections.react && selections.typescript) {
    extensions.push('tsx');
  }

  return `*.{${extensions.join(',')}}`;
}

function semanticReleaseWorkflow(config: PackageConfig, templates: FeatureTemplateMap): string {
  const selections = config.features as FeatureSelections;
  const manager = config.packageManager;
  const bun = manager === 'bun';
  const huskyEnv = selections.husky ? '  HUSKY: 0\n' : '';
  const bunEnv = bun
    ? '  BUN_VERSION: latest\n  BUN_LOCKFILE: bun.lock\n  BUN_CACHE_PATH: ~/.bun/install/cache\n'
    : '';
  const bunSetup = bun
    ? [
        '      - uses: oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2.2.0',
        '        with:',
        '          bun-version: ${{ env.BUN_VERSION }}',
        '      - uses: actions/cache@55cc8345863c7cc4c66a329aec7e433d2d1c52a9 # v6.1.0',
        '        with:',
        '          path: ${{ env.BUN_CACHE_PATH }}',
        '          key: ${{ runner.os }}-bun-${{ hashFiles(env.BUN_LOCKFILE) }}',
        '          restore-keys: |',
        '            ${{ runner.os }}-bun-',
        '',
      ].join('\n')
    : '';
  const setupPackageManager =
    manager === 'pnpm'
      ? '      - run: npm install -g pnpm@11\n'
      : manager === 'yarn'
        ? '      - run: npm install -g yarn@1.22.22\n'
        : '';
  const installCommands: Record<PackageConfig['packageManager'], string> = {
    bun: 'bun install --frozen-lockfile',
    npm: 'npm ci',
    pnpm: 'pnpm install --frozen-lockfile',
    yarn: 'yarn install --frozen-lockfile',
  };
  const typeCheckStep = selections.typescript ? `      - run: ${manager} run type-check\n` : '';
  const lintStep = selections.eslint ? `      - run: ${manager} run lint\n` : '';

  return renderTemplate(requireTemplate(templates, 'semantic-release/release.yml.tmpl'), {
    bunEnv,
    bunSetup,
    huskyEnv,
    installCommand: installCommands[manager],
    lintStep,
    packageManager: manager,
    setupPackageManager,
    typeCheckStep,
  });
}

function buildReadme(
  config: PackageConfig,
  templateContents: string,
  pkg: JsonObject,
  requirements: readonly string[],
  usageBlock: string,
  sections: ReadonlyArray<{ content: string; id: string }>,
): string {
  const selections = config.features as FeatureSelections;
  const scripts = isJsonObject(pkg.scripts) ? pkg.scripts : {};
  const sourcePath = selections.react
    ? `src/index.${selections.typescript ? 'tsx' : 'jsx'}`
    : `src/index.${selections.typescript ? 'ts' : 'js'}`;
  const scriptLines = SCRIPT_ORDER.filter((name) => typeof scripts[name] === 'string').map(
    (name) => {
      const comment =
        name === 'build'
          ? `bundle ${sourcePath} into dist/${selections.typescript ? ' with type declarations' : ''}`
          : name === 'test'
            ? testComment(selections.testRunner)
            : (SCRIPT_COMMENTS[name] ?? 'run the script');

      return `${config.packageManager} run ${name} # ${comment}`;
    },
  );
  const sectionsBlock = sections.map((section) => `${section.content.trimEnd()}\n\n`).join('');
  const uniqueRequirements = [...new Set(requirements)];

  return renderTemplate(templateContents, {
    author: config.author,
    copyrightHolder: config.author || config.packageName,
    description: config.description,
    keywordsProperty:
      config.keywords.length > 0 ? `  "keywords": ${JSON.stringify(config.keywords)},\n` : '',
    license: config.license,
    packageManager: config.packageManager,
    packageName: config.packageName,
    privateProperty: config.private ? '  "private": true,\n' : '',
    requirementsBlock: uniqueRequirements.join('\n'),
    scriptsBlock: scriptLines.join('\n'),
    sectionsBlock,
    testCommand: config.testCommand,
    usageBlock: usageBlock.trimEnd(),
    year: config.year,
  });
}

function testComment(runner: FeatureSelections['testRunner']): string {
  switch (runner) {
    case 'bun-test':
      return 'run the tests with Bun test';

    case 'jest':
      return 'run the tests with Jest';

    case 'node-test':
      return 'run the tests with node:test';

    case 'vitest':
      return 'run the tests with Vitest';
  }
}

function eslintExtraOptions(selections: FeatureSelections): string {
  const rules: string[] = [];

  if (selections.testRunner === 'bun-test') {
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

  if (selections.react && !selections.typescript && selections.reactMinVersion === '16.8') {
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

  if (rules.length === 0) {
    return '';
  }

  return ['', '  rules: {', ...rules, '  },'].join('\n');
}

/**
 * Builds all generated files for a configuration that has composable features.
 *
 * The base template supplies the skeleton; enabled features contribute
 * structured changes to shared documents and additional files. Conflicts throw
 * instead of silently overwriting.
 *
 * @param config Resolved package configuration with feature selections.
 * @param template Loaded base template.
 * @param featureTemplates Loaded feature template contents keyed by template
 *   path.
 * @returns Planned files in deterministic order.
 */
export function composeFeatureFiles(
  config: PackageConfig,
  template: LoadedTemplate,
  featureTemplates: FeatureTemplateMap,
): PlannedFile[] {
  const selections = config.features;

  if (!selections) {
    throw new Error('Feature selections are required to compose a project.');
  }

  const baseValues: Record<string, string> = {
    author: config.author,
    copyrightHolder: config.author || config.packageName,
    description: config.description,
    keywordsProperty:
      config.keywords.length > 0 ? `  "keywords": ${JSON.stringify(config.keywords)},\n` : '',
    license: config.license,
    packageManager: config.packageManager,
    packageName: config.packageName,
    privateProperty: config.private ? '  "private": true,\n' : '',
    requirementsBlock: BASE_REQUIREMENT,
    scriptsBlock: `${config.packageManager} run build # bundle src/index.js into dist/\n${config.testCommand} # run the tests`,
    sectionsBlock: '',
    testCommand: config.testCommand,
    usageBlock: renderTemplate(DEFAULT_VANILLA_USAGE, { packageName: config.packageName }),
    year: config.year,
  };

  const baseFiles = new Map(
    template.files.map((file) => {
      assertSafeTarget(file.target);

      const rendered =
        file.target === 'README.md' ? file.contents : renderTemplate(file.contents, baseValues);

      return [file.target, { ...file, contents: rendered }];
    }),
  );

  const packageTemplate = baseFiles.get('package.json');

  if (!packageTemplate) {
    throw new Error(`Template has no package.json: ${template.name}`);
  }

  let pkg: JsonObject;

  try {
    pkg = JSON.parse(packageTemplate.contents) as JsonObject;
  } catch {
    throw new Error('Invalid package.json template');
  }

  const scripts = objectField(pkg, 'scripts');
  delete scripts.test;

  const requirements = [BASE_REQUIREMENT];
  const gitignoreEntries: string[] = [];
  const sections: Array<{ content: string; id: string }> = [];
  const hookContributions: GitHookContribution[] = [];
  const extraFiles: PlannedFile[] = [];
  let usageBlock = renderTemplate(
    requireTemplate(featureTemplates, 'readme/usage-vanilla.md.tmpl'),
    { packageName: config.packageName },
  );
  let tsconfigContents: string | undefined;
  let eslintContents: string | undefined;
  let testTarget: { contents: string; path: string } = { contents: '', path: '' };

  const addSection = (id: string, content: string): void => {
    if (sections.some((section) => section.id === id)) {
      throw new Error(`Conflicting README section "${id}"`);
    }

    sections.push({ id, content });
  };

  if (selections.typescript) {
    addDependencies(pkg, 'devDependencies', {
      '@types/bun': '^1.4.5',
      '@types/node': '^20.19.43',
      'esbuild': '^0.28.2',
      'rollup-plugin-delete': '^3.0.2',
      'rollup-plugin-dts': '^6.5.1',
      'rollup-plugin-esbuild': '^6.2.1',
      'typescript': '~6.0.3',
    });
    addScripts(pkg, { 'type-check': 'tsc --noEmit' });
    setPackageField(pkg, 'types', './dist/index.d.ts');
    addTypesExports(pkg);
    tsconfigContents = requireTemplate(featureTemplates, 'typescript/tsconfig.json');
  }

  if (selections.react) {
    const react = reactVersionSettings(selections.reactMinVersion);
    const devDependencies: Record<string, string> = {
      'esbuild': '^0.28.2',
      'react': react.devRange,
      'react-dom': react.devRange,
      'rollup-plugin-esbuild': '^6.2.1',
    };

    if (selections.typescript) {
      devDependencies['@types/react'] = react.typesReact;
      devDependencies['@types/react-dom'] = react.typesReactDom;
    }

    addDependencies(pkg, 'peerDependencies', { react: react.peerRange });
    addDependencies(pkg, 'devDependencies', devDependencies);
    requirements.push(
      `- React ${selections.reactMinVersion === '16.8' ? '16.8' : selections.reactMinVersion} or newer is a peer dependency.`,
    );
    usageBlock = renderTemplate(requireTemplate(featureTemplates, 'react/readme-usage.md.tmpl'), {
      packageName: config.packageName,
    });

    if (tsconfigContents) {
      const parsed = JSON.parse(tsconfigContents) as {
        compilerOptions: Record<string, unknown>;
        include?: unknown;
      };

      parsed.compilerOptions.jsx = react.jsxOption;
      tsconfigContents = `${JSON.stringify(parsed, null, 2)}\n`;
    }
  }

  if (selections.eslint) {
    addDependencies(pkg, 'devDependencies', {
      'eslint': '^10.17.0',
      'eslint-config-any': '^3.0.0-beta.3',
      'typescript': '~6.0.3',
    });
    addScripts(pkg, { 'lint': 'eslint', 'lint:fix': 'eslint --fix' });
    eslintContents = renderTemplate(
      requireTemplate(featureTemplates, 'eslint/eslint.config.mjs.tmpl'),
      {
        extraOptions: eslintExtraOptions(selections),
        factory: selections.eslintPreset,
      },
    );
  }

  if (selections.husky) {
    if (!config.git) {
      throw new Error('Git hooks require Git initialization.');
    }

    addDependencies(pkg, 'devDependencies', { husky: '^9.1.7' });
    addScripts(pkg, { prepare: 'husky' });
    hookContributions.push(
      {
        featureId: 'husky',
        hook: 'pre-commit',
        lines: ['echo "No pre-commit hook defined. Skipping..."'],
        placeholder: true,
      },
      {
        featureId: 'husky',
        hook: 'commit-msg',
        lines: ['echo "No commit-msg hook defined. Skipping..."'],
        placeholder: true,
      },
      {
        featureId: 'husky',
        hook: 'pre-push',
        lines: ['echo "No pre-push hook defined. Skipping..."'],
        placeholder: true,
      },
    );

    if (selections.huskyQuality) {
      const lines: string[] = [];

      if (selections.typescript) {
        lines.push(`${config.packageManager} run type-check`);
      }

      if (selections.eslint) {
        lines.push(`${config.packageManager} run lint`);
      }

      lines.push(`${config.packageManager} run test`);
      hookContributions.push({
        featureId: 'husky',
        hook: 'pre-push',
        lines,
      });
    }

    addSection(
      'git-hooks',
      renderTemplate(requireTemplate(featureTemplates, 'husky/readme-section.md.tmpl'), {
        packageManager: config.packageManager,
      }),
    );
  }

  if (selections.lintStaged) {
    if (!selections.husky) {
      throw new Error('Feature "lint-staged" contributes Git hook "pre-commit" without Husky');
    }

    if (!selections.eslint) {
      throw new Error(
        'Git hook script "lint-staged" requires a linter feature (for example --eslint)',
      );
    }

    addDependencies(pkg, 'devDependencies', { 'lint-staged': '^17.6.3' });
    setPackageField(pkg, 'lint-staged', {
      '*.md': ['eslint --fix'],
      [lintStagedGlobs(selections)]: ['eslint --fix'],
    });
    hookContributions.push({
      featureId: 'lint-staged',
      hook: 'pre-commit',
      lines: [packageManagerExec(config.packageManager, 'lint-staged')],
    });
  }

  if (selections.commitlint) {
    if (!selections.husky) {
      throw new Error('Feature "commitlint" contributes Git hook "commit-msg" without Husky');
    }

    addDependencies(pkg, 'devDependencies', {
      '@commitlint/cli': '^21.3.0',
      '@commitlint/config-conventional': '^21.3.0',
    });
    hookContributions.push({
      featureId: 'commitlint',
      hook: 'commit-msg',
      lines: [`${packageManagerExec(config.packageManager, 'commitlint')} --edit "$1"`],
    });
    extraFiles.push({
      contents: requireTemplate(featureTemplates, 'commitlint/commitlintrc'),
      path: '.commitlintrc',
    });
  }

  if (selections.testRunner === 'bun-test' && config.packageManager !== 'bun') {
    throw new Error('Bun test requires the Bun package manager');
  }

  const runner = buildTestRunnerContribution(selections);

  addDependencies(pkg, 'devDependencies', runner.devDependencies);
  addScripts(pkg, runner.scripts);
  requirements.push(...runner.requirementNotes);
  gitignoreEntries.push(...runner.gitignoreEntries);
  extraFiles.push(
    ...runner.files.map((file) => {
      assertSafeTarget(file.target);

      return {
        contents: renderTemplate(
          requireTemplate(featureTemplates, file.template),
          file.values ?? {},
        ),
        path: file.target,
      };
    }),
  );

  const testTemplate = runner.testTemplate;

  assertSafeTarget(testTemplate.target);
  testTarget = {
    contents: renderTemplate(
      requireTemplate(featureTemplates, testTemplate.template),
      testTemplate.values ?? {},
    ),
    path: testTemplate.target,
  };

  if (selections.semanticRelease) {
    if (!config.git) {
      throw new Error('Semantic Release requires Git initialization.');
    }

    if (config.private) {
      throw new Error(
        `Semantic Release requires a publishable package; "${config.packageName}" is marked private`,
      );
    }

    addDependencies(pkg, 'devDependencies', {
      '@semantic-release/commit-analyzer': '^14.0.0',
      '@semantic-release/github': '^12.0.11',
      '@semantic-release/npm': '^14.0.0',
      '@semantic-release/release-notes-generator': '^15.0.1',
      'conventional-changelog-conventionalcommits': '^10.4.1',
      'semantic-release': '^26.0.2',
    });
    addScripts(pkg, { release: 'semantic-release' });
    extraFiles.push(
      {
        contents: requireTemplate(featureTemplates, 'semantic-release/releaserc'),
        path: '.releaserc',
      },
      {
        contents: semanticReleaseWorkflow(config, featureTemplates),
        path: '.github/workflows/release.yml',
      },
    );
    addSection(
      'releasing',
      requireTemplate(featureTemplates, 'semantic-release/readme-section.md'),
    );
  }

  // Validate hook contributions against the closed allowlist even when Husky is disabled.
  const hooks = mergeGitHooks(hookContributions);
  const hookFiles: PlannedFile[] = [];

  if (selections.husky) {
    GIT_HOOK_NAMES.forEach((hook) => {
      const contents = hooks.get(hook);

      if (contents !== undefined) {
        hookFiles.push({ contents, path: `.husky/${hook}` });
      }
    });
  }

  const sourceTarget =
    selections.react && selections.typescript
      ? 'src/index.tsx'
      : selections.react
        ? 'src/index.jsx'
        : selections.typescript
          ? 'src/index.ts'
          : 'src/index.js';
  const sourceContents = selections.react
    ? requireTemplate(
        featureTemplates,
        `react/src/index.${selections.reactMinVersion === '16.8' ? 'classic' : 'automatic'}.${selections.typescript ? 'tsx' : 'jsx'}`,
      )
    : selections.typescript
      ? requireTemplate(featureTemplates, 'typescript/src/index.ts')
      : (baseFiles.get('src/index.js')?.contents ?? '');

  let rollupContents = baseFiles.get('rollup.config.js')?.contents ?? '';

  if (selections.typescript) {
    const react = reactVersionSettings(selections.reactMinVersion);
    const esbuildOptions = selections.react
      ? `{ target: 'esnext', jsx: '${react.esbuildJsx}' }`
      : "{ target: 'esnext' }";
    const extraExternals =
      selections.react && !react.classic
        ? "      'react/jsx-runtime',\n      'react/jsx-dev-runtime',\n"
        : '';

    rollupContents = renderTemplate(
      requireTemplate(featureTemplates, 'build/rollup.typescript.js.tmpl'),
      {
        esbuildOptions,
        extraExternals,
        input: sourceTarget,
      },
    );
  } else if (selections.react) {
    const react = reactVersionSettings(selections.reactMinVersion);

    rollupContents = renderTemplate(
      requireTemplate(featureTemplates, 'build/rollup.react.js.tmpl'),
      {
        esbuildOptions: `{ target: 'esnext', jsx: '${react.esbuildJsx}' }`,
        externalList: react.externals.map((name) => `'${name}'`).join(', '),
      },
    );
  }

  const finalFiles: PlannedFile[] = [];
  const emitted = new Set<string>();

  const pushFile = (path: string, contents: string): void => {
    assertSafeTarget(path);

    if (emitted.has(path)) {
      throw new Error(`Conflicting file "${path}"`);
    }

    emitted.add(path);
    finalFiles.push({ contents, path });
  };

  const readmeTemplate = baseFiles.get('README.md')?.contents;

  baseFiles.forEach((file) => {
    switch (file.target) {
      case '.gitignore':
        pushFile('.gitignore', mergeGitignore(file.contents, gitignoreEntries));
        break;

      case 'package.json':
        pushFile('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
        break;

      case 'README.md':
        if (readmeTemplate) {
          pushFile(
            'README.md',
            buildReadme(config, readmeTemplate, pkg, requirements, usageBlock, sections),
          );
        }

        break;

      case 'rollup.config.js':
        pushFile('rollup.config.js', rollupContents);
        break;

      case 'src/index.js':
        pushFile(sourceTarget, sourceContents);
        break;

      case 'tests/index.test.js':
        pushFile(testTarget.path, testTarget.contents);
        break;

      default:
        pushFile(file.target, file.contents);
    }
  });

  if (!emitted.has(sourceTarget)) {
    pushFile(sourceTarget, sourceContents);
  }

  if (!emitted.has(testTarget.path)) {
    pushFile(testTarget.path, testTarget.contents);
  }

  if (baseFiles.get('README.md')) {
    // already emitted in base order
  }

  if (tsconfigContents) {
    pushFile('tsconfig.json', tsconfigContents);
  }

  if (eslintContents) {
    pushFile('eslint.config.mjs', eslintContents);
  }

  extraFiles.forEach((file) => {
    pushFile(file.path, file.contents);
  });

  hookFiles.forEach((file) => {
    pushFile(file.path, file.contents);
  });

  return finalFiles;
}

/**
 * Resolves the ordered husky hook presets selected by a feature configuration.
 *
 * @param selections Feature selections.
 * @returns Selected hook presets.
 */
export function selectedHuskyHooks(selections: FeatureSelections): HuskyHookPreset[] {
  const hooks: HuskyHookPreset[] = [];

  if (selections.commitlint) {
    hooks.push('commitlint');
  }

  if (selections.lintStaged) {
    hooks.push('lint-staged');
  }

  if (selections.huskyQuality) {
    hooks.push('quality');
  }

  return hooks;
}
