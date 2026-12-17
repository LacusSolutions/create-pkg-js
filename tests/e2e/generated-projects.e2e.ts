import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import {
  assertProjectCommandSucceeded,
  createGeneratedWorkspace,
  generatedEnvironment,
  type GeneratedWorkspace,
  HOOK_CASE_ID,
  runPackageScript,
  runProjectCommand,
  scaffoldGeneratedProject,
  shouldRunCoverage,
  withoutHuskySkip,
} from './helpers/generated-projects';
import { GOLDEN_CASES } from './helpers/golden-cases';

let activeWorkspace: GeneratedWorkspace;

beforeAll(
  async () => {
    activeWorkspace = await createGeneratedWorkspace();
  },
  { timeout: 60_000 },
);

afterAll(
  async () => {
    if (activeWorkspace) {
      await activeWorkspace.cleanup();
    }
  },
  { timeout: 30_000 },
);

describe('generated projects', () => {
  GOLDEN_CASES.forEach((testCase) => {
    it(`installs, builds, lints, type-checks, and tests ${testCase.id}`, async () => {
      const target = await scaffoldGeneratedProject(
        testCase,
        activeWorkspace.workspace,
        activeWorkspace.gitConfigPath,
      );
      const env = generatedEnvironment(activeWorkspace.gitConfigPath);
      const packageManager = testCase.combination.packageManager;
      const { features } = testCase.combination;
      const runScript = async (script: string): Promise<void> => {
        const result = await runPackageScript(packageManager, target, script, env);

        assertProjectCommandSucceeded(result, `${testCase.id} ${script}`);
      };

      await runScript('build');
      expect(existsSync(join(target, 'dist/index.js'))).toBe(true);

      if (features.typescript) {
        expect(existsSync(join(target, 'dist/index.d.ts'))).toBe(true);
        await runScript('type-check');
      }

      if (features.eslint) {
        await runScript('lint');
      }

      await runScript('test');

      if (shouldRunCoverage(testCase.id)) {
        await runScript('test:coverage');

        const coverageDirectory = join(target, 'coverage');

        expect(existsSync(coverageDirectory)).toBe(true);
        expect((await readdir(coverageDirectory)).length).toBeGreaterThan(0);
      }

      if (testCase.id === HOOK_CASE_ID) {
        const prepareEnv = withoutHuskySkip(env);
        const prepareResult = await runPackageScript(packageManager, target, 'prepare', prepareEnv);

        assertProjectCommandSucceeded(prepareResult, `${testCase.id} prepare`);
        expect(existsSync(join(target, '.git'))).toBe(true);
        expect(existsSync(join(target, '.husky/_'))).toBe(true);

        const hooksPath = await runProjectCommand('git', ['config', '--get', 'core.hooksPath'], {
          cwd: target,
          env: prepareEnv,
        });

        assertProjectCommandSucceeded(hooksPath, `${testCase.id} hooksPath`);
        expect(hooksPath.stdout.trim()).toBe('.husky/_');
      }
    }, 600_000);
  });
});
