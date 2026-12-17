import { basename, resolve } from 'node:path';

import { type SupportedPackageManager } from '../package-manager';
import { type FeatureSelections } from './features/types';

export const DEFAULT_DESCRIPTION = 'A JavaScript package.';
export const DEFAULT_LICENSE = 'MIT';
export const DEFAULT_TEMPLATE = 'vanilla-js';

export interface PackageConfig {
  author: string;
  description: string;
  features?: FeatureSelections;
  git: boolean;
  install: boolean;
  keywords: string[];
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
 * Checks whether a string looks like an email address.
 *
 * This is a usability check, not full RFC 5322 validation.
 *
 * @param email Candidate address.
 * @returns Whether the address has a local part, `@`, and a dotted domain.
 */
function isValidEmail(email: string): boolean {
  if (email.length === 0 || /\s/.test(email)) {
    return false;
  }

  const at = email.indexOf('@');

  if (at <= 0 || at !== email.lastIndexOf('@')) {
    return false;
  }

  const labels = email.slice(at + 1).split('.');

  return labels.length > 1 && labels.every((label) => label.length > 0);
}

/**
 * Formats a Git identity as an npm author field.
 *
 * Invalid email addresses are dropped so a broken Git configuration cannot
 * produce an invalid default.
 *
 * @param name Git user name, possibly empty.
 * @param email Git user email, possibly empty.
 * @returns `Name <email>`, the name, `<email>`, or an empty string.
 */
export function formatAuthor(name: string, email: string): string {
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const address = isValidEmail(trimmedEmail) ? trimmedEmail : '';

  if (trimmedName && address) {
    return `${trimmedName} <${address}>`;
  }

  if (trimmedName) {
    return trimmedName;
  }

  if (address) {
    return `<${address}>`;
  }

  return '';
}

/**
 * Splits a comma-separated keyword list into a deduplicated array.
 *
 * @param value Raw comma-separated input.
 * @returns Trimmed, non-empty, unique keywords.
 */
export function parseKeywords(value: string): string[] {
  const seen = new Set<string>();

  return value
    .split(',')
    .map((keyword) => keyword.trim())
    .filter((keyword) => {
      if (keyword.length === 0 || seen.has(keyword)) {
        return false;
      }

      seen.add(keyword);

      return true;
    });
}

/**
 * Validates a prompted author value.
 *
 * An empty value is allowed because the field is optional. A value with angle
 * brackets must use the `Name <email>` form with a plausible address; a value
 * without brackets is accepted as a plain name.
 *
 * @param author Candidate author.
 * @returns An error message, or `null` when the value is acceptable.
 */
export function validateAuthor(author: string): null | string {
  const trimmed = author.trim();

  if (trimmed.length === 0) {
    return null;
  }

  const openBracket = trimmed.indexOf('<');
  const closeBracket = trimmed.indexOf('>');

  if (openBracket === -1 && closeBracket === -1) {
    return null;
  }

  if (
    openBracket === -1
    || closeBracket !== trimmed.length - 1
    || trimmed.lastIndexOf('<') !== openBracket
    || trimmed.lastIndexOf('>') !== closeBracket
  ) {
    return 'Use the format "Name <email>".';
  }

  return isValidEmail(trimmed.slice(openBracket + 1, closeBracket).trim())
    ? null
    : 'Enter a valid email address.';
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
