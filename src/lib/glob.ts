import { glob } from 'tinyglobby';

export interface GlobOptions {
  /**
   * Returns absolute paths instead of paths relative to `cwd`.
   */
  absolute?: boolean;
  /**
   * Directory the patterns are resolved from.
   */
  cwd?: string;
  /**
   * Includes entries that start with a dot.
   */
  dot?: boolean;
  /**
   * Patterns excluded from the result.
   */
  ignore?: readonly string[] | string;
  /**
   * Returns only directories.
   */
  onlyDirectories?: boolean;
  /**
   * Returns only files.
   */
  onlyFiles?: boolean;
}

/**
 * File globbing the application needs.
 */
export interface Globber {
  /**
   * Finds files and directories that match the patterns.
   *
   * @param patterns One or more glob patterns.
   * @param options Matching and output options.
   * @returns The matching paths.
   */
  find: (patterns: readonly string[] | string, options?: GlobOptions) => Promise<string[]>;
}

/**
 * Builds the globber used by the executable.
 *
 * @returns A globber backed by tinyglobby.
 */
export function createTinyGlobber(): Globber {
  return {
    find: (patterns, options = {}): Promise<string[]> => glob(patterns, options),
  };
}
