import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildCliArguments } from './combinations';
import { type GoldenTestCase } from './golden-cases';
import { createProcessEnvironment, ensureBuiltBundle, runCliProcess } from './process';

export interface GeneratedWorkspace {
  cleanup: () => Promise<void>;
  gitConfigPath: string;
  workspace: string;
}

export interface ProjectCommandResult {
  exitCode: null | number;
  stderr: string;
  stdout: string;
}

const COVERAGE_CASES = new Set([
  'react-automatic-ts-jest-npm',
  'react-classic-bun-test-bun',
  'typescript-vitest-colocated-pnpm',
  'vanilla-node-test-npm',
]);

export const HOOK_CASE_ID = 'react-classic-bun-test-bun';
const SCRIPT_TIMEOUT_MS = 180_000;
const SCAFFOLD_TIMEOUT_MS = 300_000;

function commandOutput(result: ProjectCommandResult): string {
  return `stdout:\n${result.stdout}\nstderr:\n${result.stderr}`;
}

/**
 * Creates an isolated workspace for generated-project execution tests.
 *
 * @returns Workspace paths and cleanup callback.
 */
export async function createGeneratedWorkspace(): Promise<GeneratedWorkspace> {
  ensureBuiltBundle();

  const workspace = await mkdtemp(join(tmpdir(), 'create-js-pkg-generated-'));
  const gitConfigPath = join(workspace, 'empty.gitconfig');

  await writeFile(gitConfigPath, '');

  return {
    cleanup: () => rm(workspace, { force: true, recursive: true }),
    gitConfigPath,
    workspace,
  };
}

/**
 * Builds a child environment for generated-project commands.
 *
 * @param gitConfigPath Isolated empty Git config file.
 * @param overrides Environment overrides.
 * @returns Deterministic environment.
 */
export function generatedEnvironment(
  gitConfigPath: string,
  overrides: NodeJS.ProcessEnv = {},
): NodeJS.ProcessEnv {
  return createProcessEnvironment(gitConfigPath, {
    CI: '1',
    HUSKY: '0',
    ...overrides,
  });
}

/**
 * Checks whether a golden case belongs to the coverage artifact sample.
 *
 * @param caseId Golden case identifier.
 * @returns Whether `test:coverage` should run for the case.
 */
export function shouldRunCoverage(caseId: string): boolean {
  return COVERAGE_CASES.has(caseId);
}

/**
 * Scaffolds a golden case into the real filesystem and lets the CLI install
 * dependencies with the selected package manager.
 *
 * @param testCase Golden test case.
 * @param workspace Generated-projects workspace.
 * @param gitConfigPath Isolated empty Git config file.
 * @returns Target project directory.
 * @throws {Error} When the CLI process exits unsuccessfully.
 */
export async function scaffoldGeneratedProject(
  testCase: GoldenTestCase,
  workspace: string,
  gitConfigPath: string,
): Promise<string> {
  const target = join(workspace, testCase.id, 'demo');
  const args = buildCliArguments(testCase.combination, target);
  const env = generatedEnvironment(gitConfigPath);
  const result = await runCliProcess({
    args,
    cwd: workspace,
    env,
    runtime: testCase.combination.packageManager === 'bun' ? 'bun' : 'node',
    timeoutMs: SCAFFOLD_TIMEOUT_MS,
  });

  if (result.exitCode !== 0) {
    throw new Error(
      `Scaffolding ${testCase.id} failed with exit code ${result.exitCode}.\n${commandOutput(result)}`,
    );
  }

  const packageManager = testCase.combination.packageManager;
  const installCommands: Record<typeof packageManager, { args: string[]; command: string }> = {
    bun: { args: ['install'], command: 'bun' },
    npm: { args: ['install', '--no-audit', '--no-fund'], command: 'npm' },
    pnpm: { args: ['install', '--config.dangerously-allow-all-builds=true'], command: 'pnpm' },
    yarn: { args: ['install', '--non-interactive'], command: 'yarn' },
  };
  const install = await runProjectCommand(
    installCommands[packageManager].command,
    installCommands[packageManager].args,
    { cwd: target, env, timeoutMs: SCAFFOLD_TIMEOUT_MS },
  );

  assertProjectCommandSucceeded(install, `${testCase.id} install`);

  return target;
}

/**
 * Runs a command in a generated project.
 *
 * @param command Executable to run.
 * @param args Argument vector.
 * @param options Working directory, environment, and timeout.
 * @returns Exit status and captured output.
 */
export function runProjectCommand(
  command: string,
  args: readonly string[],
  {
    cwd,
    env,
    timeoutMs = SCRIPT_TIMEOUT_MS,
  }: {
    cwd: string;
    env: NodeJS.ProcessEnv;
    timeoutMs?: number;
  },
): Promise<ProjectCommandResult> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, [...args], {
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill('SIGKILL');
        reject(
          new Error(
            `Command timed out: ${command} ${args.join(' ')}\n${commandOutput({ exitCode: null, stderr, stdout })}`,
          ),
        );
      }
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.once('error', (error) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(error);
      }
    });
    child.once('close', (exitCode) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolvePromise({ exitCode, stderr, stdout });
      }
    });
  });
}

/**
 * Runs a package.json script through the project's package manager.
 *
 * @param packageManager Selected package manager.
 * @param target Generated project directory.
 * @param script Script name.
 * @param env Process environment.
 * @returns Exit status and output.
 */
export function runPackageScript(
  packageManager: string,
  target: string,
  script: string,
  env: NodeJS.ProcessEnv,
): Promise<ProjectCommandResult> {
  return runProjectCommand(packageManager, ['run', script], { cwd: target, env });
}

/**
 * Throws a descriptive error unless a generated-project command succeeded.
 *
 * @param result Captured command result.
 * @param label Human-readable command label.
 * @throws {Error} When the command failed.
 */
export function assertProjectCommandSucceeded(result: ProjectCommandResult, label: string): void {
  if (result.exitCode !== 0) {
    throw new Error(`${label} failed with exit code ${result.exitCode}.\n${commandOutput(result)}`);
  }
}

/**
 * Removes HUSKY from an environment so a prepare script can install hooks.
 *
 * @param env Base environment.
 * @returns Environment without HUSKY.
 */
export function withoutHuskySkip(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const copy = { ...env };

  delete copy.HUSKY;

  return copy;
}
