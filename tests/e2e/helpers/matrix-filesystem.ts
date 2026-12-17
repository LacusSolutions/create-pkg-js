import { readdir, readFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';

import { type FileSystem } from '../../../src/lib/filesystem';
import { DEFAULT_TEMPLATE_ROOT, PACKAGE_JSON_PATH } from '../../../src/paths';

export interface TemplateSeed {
  directories: Set<string>;
  files: Map<string, string>;
}

export interface MatrixFileSystem extends FileSystem {
  filesWritten: Map<string, string>;
  readTargetFiles: (targetDirectory: string) => Map<string, string>;
}

async function collectDirectory(
  directory: string,
  files: Map<string, string>,
  directories: Set<string>,
): Promise<void> {
  directories.add(directory);

  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      await collectDirectory(entryPath, files, directories);
    } else {
      files.set(entryPath, await readFile(entryPath, 'utf8'));
    }
  }
}

let seedPromise: Promise<TemplateSeed> | undefined;

/**
 * Loads the real shipped templates and package manifest once for the matrix.
 *
 * @returns Read-only filesystem seed containing the template assets.
 */
export function loadTemplateSeed(): Promise<TemplateSeed> {
  seedPromise ??= (async (): Promise<TemplateSeed> => {
    const files = new Map<string, string>();
    const directories = new Set<string>();

    await collectDirectory(DEFAULT_TEMPLATE_ROOT, files, directories);
    files.set(PACKAGE_JSON_PATH, await readFile(PACKAGE_JSON_PATH, 'utf8'));

    return { directories, files };
  })();

  return seedPromise;
}

/**
 * Creates an isolated in-memory filesystem over the shipped templates.
 *
 * Reads fall back to the immutable template seed, while writes and created
 * directories stay local to this instance so combinations cannot leak into each
 * other.
 *
 * @param seed Template seed returned by {@link loadTemplateSeed}.
 * @returns Filesystem adapter exposing the written files.
 */
export function createMatrixFileSystem(seed: TemplateSeed): MatrixFileSystem {
  const filesWritten = new Map<string, string>();
  const createdDirectories = new Set<string>();

  const addDirectory = (path: string): void => {
    let current = path;

    for (;;) {
      createdDirectories.add(current);

      const parent = dirname(current);

      if (parent === current) {
        break;
      }

      current = parent;
    }
  };

  const exists = (path: string): boolean =>
    filesWritten.has(path)
    || seed.files.has(path)
    || createdDirectories.has(path)
    || seed.directories.has(path);

  return {
    filesWritten,
    exists: (path: string): Promise<boolean> => Promise.resolve(exists(path)),
    isDirectory: (path: string): Promise<boolean> => {
      if (filesWritten.has(path) || seed.files.has(path)) {
        return Promise.resolve(false);
      }

      return Promise.resolve(createdDirectories.has(path) || seed.directories.has(path));
    },
    mkdir: (path: string): Promise<void> => {
      addDirectory(path);

      return Promise.resolve();
    },
    readDirectory: (path: string): Promise<string[]> => {
      const prefix = path.endsWith(sep) ? path : `${path}${sep}`;
      const entries = new Set<string>();

      [
        ...seed.files.keys(),
        ...seed.directories,
        ...filesWritten.keys(),
        ...createdDirectories,
      ].forEach((entry) => {
        if (entry.startsWith(prefix)) {
          const [child] = entry.slice(prefix.length).split(sep);

          if (child) {
            entries.add(child);
          }
        }
      });

      return Promise.resolve([...entries].sort());
    },
    readFile: (path: string): Promise<string> => {
      const contents = filesWritten.get(path) ?? seed.files.get(path);

      if (contents === undefined) {
        return Promise.reject(new Error(`ENOENT: ${path}`));
      }

      return Promise.resolve(contents);
    },
    readTargetFiles: (targetDirectory: string): Map<string, string> => {
      const targetFiles = new Map<string, string>();

      filesWritten.forEach((contents, filePath) => {
        const relativePath = relative(targetDirectory, filePath);

        if (relativePath && !relativePath.startsWith('..') && !isAbsolute(relativePath)) {
          targetFiles.set(relativePath.split(sep).join('/'), contents);
        }
      });

      return targetFiles;
    },
    writeFile: (path: string, contents: string): Promise<void> => {
      addDirectory(dirname(path));
      filesWritten.set(path, contents);

      return Promise.resolve();
    },
  };
}
