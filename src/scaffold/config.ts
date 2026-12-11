import { basename } from 'node:path';

import { type SupportedPackageManager } from '../package-manager';

export const DEFAULT_DESCRIPTION = 'A JavaScript package.';
export const DEFAULT_LICENSE = 'MIT';
export const DEFAULT_TEMPLATE = 'vanilla-js';

export interface PackageConfig {
  author: string;
  description: string;
  git: boolean;
  install: boolean;
  license: string;
  packageManager: SupportedPackageManager;
  packageName: string;
  private: boolean;
  targetDirectory: string;
  template: string;
  testCommand: string;
  year: string;
}

const PACKAGE_NAME_PATTERN = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

/**
 * Validates a package name against the npm rules the template supports.
 *
 * @param name Candidate package name.
 * @returns An error message, or `null` when the name is valid.
 */
export function validatePackageName(name: string): null | string {
  if (name.length === 0) {
    return 'Package name is required.';
  }

  if (name.length > 214) {
    return 'Package name must be at most 214 characters.';
  }

  if (!PACKAGE_NAME_PATTERN.test(name)) {
    return 'Use a lowercase npm package name, optionally scoped as @scope/name.';
  }

  return null;
}

/**
 * Derives a package name from a target directory.
 *
 * @param directory Absolute or relative directory path.
 * @returns The directory basename.
 */
export function nameFromDirectory(directory: string): string {
  return basename(directory);
}

/**
 * Derives the default directory name from a package name.
 *
 * Scoped names use the unscoped segment: `@scope/pkg` becomes `pkg`.
 *
 * @param name Package name.
 * @returns The directory name.
 */
export function directoryFromName(name: string): string {
  return name.includes('/') ? name.slice(name.indexOf('/') + 1) : name;
}
