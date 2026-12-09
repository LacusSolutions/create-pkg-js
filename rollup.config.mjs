import typeScriptPlugin from '@rollup/plugin-typescript';
import { chmod } from 'node:fs/promises';
import { builtinModules } from 'node:module';
import { defineConfig } from 'rollup';
import deletePlugin from 'rollup-plugin-delete';

import packageMeta from './package.json' with { type: 'json' };

const bannerTitle = 'Lacus Solutions :: create-js-pkg';
const creationYear = 2026;
const entryPoint = 'src/bin.ts';
const outputDirectory = 'bin';

const { author, license, version, dependencies, peerDependencies } = packageMeta;

if (!author?.name || !license || !version) {
  throw new Error('Missing build params in `package.json`.');
}

const currentYear = new Date().getFullYear();
const licenseCoveragePeriod =
  currentYear === creationYear ? currentYear : `${creationYear}-${currentYear}`;

const banner = `#!/usr/bin/env node
/**
 * ${bannerTitle} v${version}
 *
 * @author ${author.name}.
 * @license ${license} - ${licenseCoveragePeriod}
 */
`;

const runtimeDependencies = [
  ...Object.keys(dependencies ?? {}),
  ...Object.keys(peerDependencies ?? {}),
];

/**
 * Keeps installed packages and Node.js built-ins out of the bundle, so the CLI
 * relies on the dependency tree installed by the package manager and on the
 * runtime that invokes it (Node.js or Bun).
 *
 * @param {string} id Module id being resolved by Rollup.
 * @returns {boolean} Whether the module must stay external.
 */
function isExternal(id) {
  return (
    id.startsWith('node:')
    || builtinModules.includes(id)
    || runtimeDependencies.some(
      (dependency) => id === dependency || id.startsWith(`${dependency}/`),
    )
  );
}

/**
 * Marks the CLI bundle as executable, so package managers that rely on the file
 * mode (rather than only the `bin` field) can run it directly.
 *
 * @returns {import('rollup').Plugin} Rollup plugin.
 */
function makeExecutablePlugin() {
  return {
    name: 'make-executable',
    async writeBundle() {
      await chmod(`${outputDirectory}/index.mjs`, 0o755);
    },
  };
}

export default defineConfig({
  input: entryPoint,
  output: {
    file: `${outputDirectory}/index.mjs`,
    format: 'es',
    sourcemap: true,
    banner,
  },
  plugins: [
    deletePlugin({ targets: `${outputDirectory}/` }),
    typeScriptPlugin({ tsconfig: './tsconfig.json' }),
    makeExecutablePlugin(),
  ],
  external: isExternal,
});
