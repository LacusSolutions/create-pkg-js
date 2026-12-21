import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export type RuntimeKind = 'bun' | 'node';

export interface CliInvocation {
  args: string[];
  command: string;
}

export interface CliProcessOptions {
  args: readonly string[];
  cwd: string;
  env?: NodeJS.ProcessEnv;
  runtime?: RuntimeKind;
  timeoutMs?: number;
}

export interface CliProcessResult {
  exitCode: null | number;
  signal: NodeJS.Signals | null;
  stderr: string;
  stdout: string;
}

const HELPER_DIRECTORY = dirname(fileURLToPath(import.meta.url));
export const ROOT_DIRECTORY = resolve(HELPER_DIRECTORY, '../../..');
export const BUNDLE_PATH = resolve(ROOT_DIRECTORY, 'bin/index.mjs');
export const OFFLINE_FETCH_PATH = resolve(HELPER_DIRECTORY, 'offline-fetch.mjs');
const OFFLINE_FETCH_URL = pathToFileURL(OFFLINE_FETCH_PATH).href;

let bundleBuilt = false;

/**
 * Builds the published bundle once for process-level E2E tests.
 *
 * @throws {Error} When the Rollup build fails.
 */
export function ensureBuiltBundle(): void {
  if (bundleBuilt) {
    return;
  }

  const result = spawnSync(runtimeExecutable('bun'), ['run', 'build'], {
    cwd: ROOT_DIRECTORY,
    encoding: 'utf8',
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`Could not build the CLI bundle:\n${result.stderr || result.stdout}`);
  }

  bundleBuilt = true;
}

/**
 * Resolves the runtime executable name for the current platform.
 *
 * @param runtime Runtime kind.
 * @returns Executable name passed to `spawn`.
 */
export function runtimeExecutable(runtime: RuntimeKind): string {
  return process.platform === 'win32' ? `${runtime}.exe` : runtime;
}

/**
 * Builds the runtime command that starts the published CLI with deterministic
 * registry responses.
 *
 * @param runtime Runtime used to execute the bundle.
 * @param args Arguments after the executable.
 * @returns Command and argument vector.
 */
export function buildCliInvocation(runtime: RuntimeKind, args: readonly string[]): CliInvocation {
  if (runtime === 'node') {
    return {
      args: ['--import', OFFLINE_FETCH_URL, BUNDLE_PATH, ...args],
      command: runtimeExecutable('node'),
    };
  }

  // Bun's --preload takes a file path; a file:// URL is not found on Windows.
  return {
    args: ['--preload', OFFLINE_FETCH_PATH, BUNDLE_PATH, ...args],
    command: runtimeExecutable('bun'),
  };
}

/**
 * Creates a temporary workspace for process-level tests.
 *
 * MacOS exposes `/var` as a symlink to `/private/var`, and child processes
 * report the canonical path, so the temporary directory is resolved there
 * before tests derive expected paths from it.
 *
 * @param prefix Temporary directory prefix.
 * @returns Absolute workspace path matching what child processes report.
 */
export async function createProcessWorkspace(prefix: string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), prefix));

  return process.platform === 'darwin' ? realpath(directory) : directory;
}

/**
 * Builds a deterministic child environment with isolated Git configuration.
 *
 * @param gitConfigPath Empty file used as the global Git config.
 * @param overrides Extra environment values.
 * @returns Environment for the CLI process.
 */
export function createProcessEnvironment(
  gitConfigPath: string,
  overrides: NodeJS.ProcessEnv = {},
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    FORCE_COLOR: '0',
    GIT_CONFIG_GLOBAL: gitConfigPath,
    GIT_CONFIG_NOSYSTEM: '1',
    NO_COLOR: '1',
  };

  delete env.npm_config_user_agent;
  delete env.NPM_CONFIG_USER_AGENT;
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;

  return { ...env, ...overrides };
}

/**
 * Runs the built CLI process and captures its output.
 *
 * @param options Process arguments and environment.
 * @returns Exit status and captured output.
 * @throws {Error} When the process cannot start or times out.
 */
export function runCliProcess({
  args,
  cwd,
  env,
  runtime = 'bun',
  timeoutMs = 15_000,
}: CliProcessOptions): Promise<CliProcessResult> {
  const invocation = buildCliInvocation(runtime, args);

  return new Promise((resolvePromise, reject) => {
    const child = spawn(invocation.command, invocation.args, {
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
        reject(new Error(`CLI process timed out.\nstdout:\n${stdout}\nstderr:\n${stderr}`));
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
    child.once('close', (exitCode, signal) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolvePromise({ exitCode, signal, stderr, stdout });
      }
    });
  });
}
