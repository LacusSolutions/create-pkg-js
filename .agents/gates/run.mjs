#!/usr/bin/env bun
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const NPM_COMMAND = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const PUBLISHED_ENTRY = 'bin/index.mjs';
const REQUIRED_TARBALL_FILES = [PUBLISHED_ENTRY, 'templates/vanilla-js/template.json'];
const FORBIDDEN_TARBALL_PATHS = [
  '.agents/',
  '.commitlintrc',
  '.github/',
  '.husky/',
  '.lintstagedrc',
  '.releaserc',
  'AGENTS.md',
  'CLAUDE.md',
  'bun.lock',
  'docs/',
  'eslint.config.mjs',
  'node_modules/',
  'rollup.config.mjs',
  'scripts/',
  'src/',
  'tests/',
  'tsconfig.json',
];

const GATES = [
  {
    description: 'Harness links, required files, and agent-agnostic layout',
    id: 'harness',
    run: () => runCommand('bun', ['.agents/gates/harness-check.mjs']),
  },
  {
    description: 'TypeScript without emitting files',
    id: 'type-check',
    run: () => runCommand('bun', ['run', 'type-check']),
  },
  {
    description: 'ESLint and Prettier',
    id: 'lint',
    run: () => runCommand('bun', ['run', 'lint']),
  },
  {
    description: 'Bun test suite',
    id: 'test',
    run: () => runCommand('bun', ['run', 'test:ci']),
  },
  {
    description: 'Rollup bundle in bin/',
    id: 'build',
    run: () => runCommand('bun', ['run', 'build']),
  },
  {
    description: 'Built CLI starts on Node.js and Bun',
    id: 'smoke',
    run: runSmokeTest,
  },
  {
    description: 'npm tarball contains the CLI and template, and excludes source or harness files',
    id: 'package',
    run: runPackageCheck,
  },
];

/**
 * Runs a command in the repository root and forwards its output.
 *
 * @param {string} command Executable to run.
 * @param {string[]} args Command arguments.
 * @returns {boolean} Whether the command exited successfully.
 */
function runCommand(command, args) {
  const result = spawnSync(command, args, { cwd: ROOT_DIRECTORY, stdio: 'inherit' });

  if (result.error) {
    console.error(`[gate] could not run ${command}: ${result.error.message}`);

    return false;
  }

  return result.status === 0;
}

/**
 * Runs a command in the repository root and captures its output.
 *
 * @param {string} command Executable to run.
 * @param {string[]} args Command arguments.
 * @returns {import('node:child_process').SpawnSyncReturns<string>} Command
 *   result.
 */
function captureCommand(command, args) {
  return spawnSync(command, args, {
    cwd: ROOT_DIRECTORY,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
}

/**
 * Verifies the built bundle starts and prints usage on both runtimes.
 *
 * @returns {boolean} Whether both smoke tests passed.
 */
function runSmokeTest() {
  const runtimes = [
    { command: 'node', label: 'Node.js' },
    { command: 'bun', label: 'Bun' },
  ];

  return runtimes.every(({ command, label }) => {
    const result = captureCommand(command, [PUBLISHED_ENTRY, '--help']);

    if (result.error) {
      console.error(`[gate] could not run ${command}: ${result.error.message}`);

      return false;
    }

    if (result.status !== 0) {
      console.error(result.stderr || result.stdout);

      return false;
    }

    if (!result.stdout.includes('Usage: create-js-pkg')) {
      console.error(`[gate] ${label} did not print the help text`);

      return false;
    }

    console.info(`[gate] ${label} smoke test passed`);

    return true;
  });
}

/**
 * Verifies the npm tarball ships the CLI and excludes source, tests, and the
 * agent harness. Mirrors the check in the publishing dry-run CI job.
 *
 * @returns {boolean} Whether the tarball contents are correct.
 */
function runPackageCheck() {
  const result = captureCommand(NPM_COMMAND, ['pack', '--dry-run', '--json', '--ignore-scripts']);

  if (result.error) {
    console.error(`[gate] could not run ${NPM_COMMAND}: ${result.error.message}`);

    return false;
  }

  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);

    return false;
  }

  let pack;

  try {
    [pack] = JSON.parse(result.stdout);
  } catch (error) {
    console.error(`[gate] could not parse npm pack output: ${error.message}`);

    return false;
  }

  const paths = (pack?.files ?? []).map((file) => file.path);

  const missing = REQUIRED_TARBALL_FILES.filter((file) => !paths.includes(file));

  if (missing.length > 0) {
    console.error(`[gate] tarball is missing: ${missing.join(', ')}`);

    return false;
  }

  const forbidden = paths.filter((path) =>
    FORBIDDEN_TARBALL_PATHS.some((prefix) => path.startsWith(prefix)),
  );

  if (forbidden.length > 0) {
    console.error(`[gate] tarball includes files it must not: ${forbidden.join(', ')}`);

    return false;
  }

  console.info(`[gate] tarball: ${paths.length} files, required files present`);

  return true;
}

/**
 * Runs the selected gates in definition order and stops at the first failure.
 *
 * @returns {number} Process exit code.
 */
function main() {
  const requested = process.argv.slice(2);

  if (requested.includes('--list')) {
    GATES.forEach((gate) => {
      console.info(`${gate.id}\t${gate.description}`);
    });

    return 0;
  }

  const unknown = requested.filter((id) => !GATES.some((gate) => gate.id === id));

  if (unknown.length > 0) {
    console.error(`[gate] unknown gate(s): ${unknown.join(', ')}`);
    console.error(`[gate] available: ${GATES.map((gate) => gate.id).join(', ')}`);

    return 1;
  }

  const requestedSet = new Set(requested);

  if (requestedSet.has('smoke') || requestedSet.has('package')) {
    requestedSet.add('build');
  }

  const selected = requested.length > 0 ? GATES.filter((gate) => requestedSet.has(gate.id)) : GATES;

  for (const gate of selected) {
    console.info(`\n[gate] ${gate.id} — ${gate.description}`);

    const startedAt = Date.now();
    const passed = gate.run();
    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(2);

    if (!passed) {
      console.error(`[gate] ${gate.id} failed after ${elapsed}s`);

      return 1;
    }

    console.info(`[gate] ${gate.id} passed in ${elapsed}s`);
  }

  console.info(`\n[gate] all ${selected.length} gates passed`);

  return 0;
}

process.exitCode = main();
