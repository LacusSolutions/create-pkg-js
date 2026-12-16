#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const MAX_AGENTS_LINES = 100;
const ENTRYPOINT = 'AGENTS.md';
const ENTRYPOINT_SHIM = 'CLAUDE.md';
const SHIM_IMPORT = '@AGENTS.md';

const REQUIRED_PATHS = [
  'AGENTS.md',
  'CLAUDE.md',
  'README.md',
  '.agents/agents/docs-writer.md',
  '.agents/agents/reviewer.md',
  '.agents/agents/test-author.md',
  '.agents/context/architecture.md',
  '.agents/context/project.md',
  '.agents/gates/README.md',
  '.agents/gates/harness-check.mjs',
  '.agents/gates/run.mjs',
  '.agents/rules/core.md',
  '.agents/rules/git.md',
  '.agents/skills/add-cli-option/SKILL.md',
  '.agents/skills/develop-tool-setup/SKILL.md',
  '.agents/skills/plan-feature/SKILL.md',
  '.agents/skills/prepare-pr/SKILL.md',
  '.agents/skills/write-tests/SKILL.md',
  '.agents/standards/cli.md',
  '.agents/standards/dependencies.md',
  '.agents/standards/documentation.md',
  '.agents/standards/testing.md',
  '.agents/standards/typescript.md',
  'docs/CONTRIBUTING.md',
  'docs/adr/0001-scaffolding-architecture.md',
  'docs/adr/0002-vanilla-js-template.md',
  'docs/adr/README.md',
  'docs/architecture.md',
  'docs/development.md',
  'docs/releasing.md',
  'docs/specs/0001-scaffolding-mvp.md',
  'docs/testing.md',
];

const FORBIDDEN_AGENT_PATHS = [
  '.claude/agents',
  '.claude/commands',
  '.claude/rules',
  '.claude/skills',
  '.codex',
  '.cursor',
  '.cursorrules',
  '.gemini',
  '.github/copilot-instructions.md',
  '.github/instructions',
  '.windsurf',
  '.windsurfrules',
];

const LINK_PATTERN = /\[[^\]]+\]\(([^)]+)\)/g;
const MARKDOWN_FILES = ['AGENTS.md', 'README.md'];
const MARKDOWN_DIRECTORIES = ['.agents', 'docs'];

/**
 * Checks whether a path exists inside the repository.
 *
 * @param {string} relativePath Repository-relative path.
 * @returns {boolean} Whether the path exists.
 */
function pathExists(relativePath) {
  return existsSync(resolve(ROOT_DIRECTORY, relativePath));
}

/**
 * Reads a repository file as UTF-8.
 *
 * @param {string} relativePath Repository-relative path.
 * @returns {string} File contents.
 */
function readRepositoryFile(relativePath) {
  return readFileSync(resolve(ROOT_DIRECTORY, relativePath), 'utf8');
}

/**
 * Lists the Markdown files under a repository directory.
 *
 * @param {string} relativeDirectory Repository-relative directory.
 * @returns {string[]} Repository-relative Markdown paths.
 */
function collectMarkdownFiles(relativeDirectory) {
  return readdirSync(resolve(ROOT_DIRECTORY, relativeDirectory), { withFileTypes: true }).flatMap(
    (entry) => {
      const child = join(relativeDirectory, entry.name);

      if (entry.isDirectory()) {
        return collectMarkdownFiles(child);
      }

      return entry.name.endsWith('.md') ? [child] : [];
    },
  );
}

/**
 * Collects every problem that makes the harness inconsistent or non-portable.
 *
 * @returns {string[]} Human-readable problems.
 */
function collectProblems() {
  const problems = [];

  REQUIRED_PATHS.filter((relativePath) => !pathExists(relativePath)).forEach((relativePath) => {
    problems.push(`missing required path: ${relativePath}`);
  });

  FORBIDDEN_AGENT_PATHS.filter((relativePath) => pathExists(relativePath)).forEach(
    (relativePath) => {
      problems.push(`tool-specific agent path must not exist: ${relativePath}`);
    },
  );

  if (!pathExists(ENTRYPOINT) || !pathExists(ENTRYPOINT_SHIM)) {
    return problems;
  }

  const entrypoint = readRepositoryFile(ENTRYPOINT);
  const shim = readRepositoryFile(ENTRYPOINT_SHIM).trim();

  if (shim !== SHIM_IMPORT) {
    problems.push(`${ENTRYPOINT_SHIM} must contain only ${SHIM_IMPORT}`);
  }

  const lineCount = entrypoint.split('\n').length;

  if (lineCount > MAX_AGENTS_LINES) {
    problems.push(`${ENTRYPOINT} has ${lineCount} lines; keep it at most ${MAX_AGENTS_LINES}`);
  }

  const markdownFiles = [
    ...MARKDOWN_FILES,
    ...MARKDOWN_DIRECTORIES.flatMap((directory) => collectMarkdownFiles(directory)),
  ];

  markdownFiles.forEach((file) => {
    const contents = readRepositoryFile(file);

    for (const match of contents.matchAll(LINK_PATTERN)) {
      const target = match[1].split('#')[0].split('?')[0];

      if (target === '' || /^(?:https?:|mailto:)/.test(target)) {
        continue;
      }

      const absoluteTarget = target.startsWith('/')
        ? resolve(ROOT_DIRECTORY, `.${target}`)
        : resolve(ROOT_DIRECTORY, dirname(file), target);

      if (!existsSync(absoluteTarget)) {
        problems.push(`${file} links to a missing path: ${target}`);
      }
    }
  });

  if (pathExists('.agents/skills')) {
    const skillDirectories = readdirSync(resolve(ROOT_DIRECTORY, '.agents/skills')).filter((name) =>
      statSync(join(ROOT_DIRECTORY, '.agents/skills', name)).isDirectory(),
    );

    skillDirectories.forEach((name) => {
      const skillPath = join('.agents/skills', name, 'SKILL.md');

      if (!pathExists(skillPath)) {
        problems.push(`skill directory has no SKILL.md: ${skillPath}`);

        return;
      }

      const skill = readRepositoryFile(skillPath);
      const [opening = '', ...rest] = skill.split(/\r?\n/);
      const closingIndex = rest.indexOf('---');
      const metadata = closingIndex === 0 ? [] : rest.slice(0, closingIndex);
      const nameLine = metadata.find((line) => /^name:\s*\S+/.test(line));
      const hasDescription = metadata.some((line) => /^description:\s*\S+/.test(line));
      const declaredName = nameLine?.slice('name:'.length).trim();

      if (opening.trim() !== '---' || closingIndex < 0 || !declaredName || !hasDescription) {
        problems.push(`skill frontmatter needs name and description: ${skillPath}`);
      } else if (declaredName !== name) {
        problems.push(`skill name "${declaredName}" must match its directory "${name}"`);
      }
    });
  }

  const packageMeta = JSON.parse(readRepositoryFile('package.json'));

  if (typeof packageMeta.scripts?.gate !== 'string') {
    problems.push('package.json must expose a `gate` script');
  }

  return problems;
}

/**
 * Runs the harness check.
 *
 * @returns {number} Process exit code.
 */
function main() {
  const problems = collectProblems();

  if (problems.length > 0) {
    problems.forEach((problem) => {
      console.error(`[harness] ${problem}`);
    });

    return 1;
  }

  console.info('[harness] AGENTS.md, .agents/, and docs/ are consistent');

  return 0;
}

process.exitCode = main();
