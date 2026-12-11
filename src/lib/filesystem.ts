import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export interface FileSystem {
  exists: (path: string) => Promise<boolean>;
  isDirectory: (path: string) => Promise<boolean>;
  mkdir: (path: string) => Promise<void>;
  readDirectory: (path: string) => Promise<string[]>;
  readFile: (path: string) => Promise<string>;
  writeFile: (path: string, contents: string) => Promise<void>;
}

/**
 * Tells whether an error means the path does not exist.
 *
 * @param error Error thrown by a filesystem call.
 * @returns Whether the error is `ENOENT`.
 */
function isMissingPathError(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}

/**
 * Builds the filesystem adapter used by the executable.
 *
 * @returns Filesystem operations backed by `node:fs/promises`.
 */
export function createNodeFileSystem(): FileSystem {
  return {
    exists: async (path): Promise<boolean> => {
      try {
        await stat(path);

        return true;
      } catch (error) {
        if (isMissingPathError(error)) {
          return false;
        }

        throw error;
      }
    },
    isDirectory: async (path) => (await stat(path)).isDirectory(),
    mkdir: async (path): Promise<void> => {
      await mkdir(path, { recursive: true });
    },
    readDirectory: (path) => readdir(path),
    readFile: (path) => readFile(path, 'utf8'),
    writeFile: async (path, contents): Promise<void> => {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, contents, 'utf8');
    },
  };
}
