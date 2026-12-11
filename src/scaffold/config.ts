import { basename, resolve } from 'node:path';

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
 * Reads the deepest segment of a directory path.
 *
 * @param directory Absolute or relative directory path.
 * @returns The directory basename.
 */
export function nameFromDirectory(directory: string): string {
  return basename(directory);
}

/**
 * Derives a package name from a target directory.
 *
 * The suggestion is the deepest path segment, lowercased and normalized to an
 * npm-safe name: spaces and other invalid characters become hyphens, accents
 * are removed, and leading/trailing separators are trimmed.
 *
 * @param directory Absolute or relative directory path.
 * @returns The normalized suggestion, or an empty string when none remains.
 */
export function suggestedPackageName(directory: string): string {
  return nameFromDirectory(directory)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '');
}

/**
 * Resolves the target directory against the working directory.
 *
 * @param cwd Current working directory.
 * @param directory Positional directory argument, if any.
 * @returns The absolute target directory; the current directory by default.
 */
export function resolveTargetDirectory(cwd: string, directory?: string): string {
  return resolve(cwd, directory ?? '.');
}
