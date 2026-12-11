import { fileURLToPath } from 'node:url';

/**
 * Directory that contains the templates shipped with the package.
 *
 * The path resolves correctly both when running from `src/` and when running
 * the bundled `bin/index.mjs`.
 */
export const DEFAULT_TEMPLATE_ROOT = fileURLToPath(new URL('../templates/', import.meta.url));

/**
 * Path to the package manifest shipped with the CLI.
 *
 * The path resolves correctly both when running from `src/` and when running
 * the bundled `bin/index.mjs`.
 */
export const PACKAGE_JSON_PATH = fileURLToPath(new URL('../package.json', import.meta.url));
