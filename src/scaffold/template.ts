import { join } from 'node:path';

import { type FileSystem } from '../lib/filesystem';
import { isSafeRelativePath } from './paths';

export interface TemplateManifestFile {
  render?: boolean;
  source: string;
  target: string;
}

export interface TemplateManifest {
  description: string;
  files: TemplateManifestFile[];
  name: string;
}

export interface LoadedTemplateFile {
  contents: string;
  render: boolean;
  source: string;
  target: string;
}

export interface LoadedTemplate {
  description: string;
  files: LoadedTemplateFile[];
  name: string;
}

/**
 * Parses and validates a template manifest.
 *
 * @param contents Raw manifest contents.
 * @param manifestPath Manifest path, used in errors.
 * @returns The parsed manifest.
 */
function parseManifest(contents: string, manifestPath: string): TemplateManifest {
  let manifest: unknown;

  try {
    manifest = JSON.parse(contents);
  } catch {
    throw new Error(`Invalid template manifest: ${manifestPath}`);
  }

  if (
    typeof manifest !== 'object'
    || manifest === null
    || !('name' in manifest)
    || !('description' in manifest)
    || !('files' in manifest)
  ) {
    throw new Error(`Invalid template manifest: ${manifestPath}`);
  }

  const candidate = manifest as TemplateManifest;

  if (
    typeof candidate.name !== 'string'
    || typeof candidate.description !== 'string'
    || !Array.isArray(candidate.files)
    || !candidate.files.every(
      (file) =>
        typeof file === 'object'
        && file !== null
        && typeof file.source === 'string'
        && typeof file.target === 'string',
    )
  ) {
    throw new Error(`Invalid template manifest: ${manifestPath}`);
  }

  return candidate;
}

/**
 * Loads a template manifest and every file it references.
 *
 * @param rootDirectory Directory that contains templates.
 * @param name Template directory name.
 * @param fileSystem Filesystem adapter.
 * @returns The loaded template, in manifest order.
 */
export async function loadTemplate(
  rootDirectory: string,
  name: string,
  fileSystem: FileSystem,
): Promise<LoadedTemplate> {
  if (!isSafeRelativePath(name)) {
    throw new Error(`Unsafe template name: ${name}`);
  }

  const templateDirectory = join(rootDirectory, name);
  const manifestPath = join(templateDirectory, 'template.json');

  if (!(await fileSystem.exists(manifestPath))) {
    throw new Error(`Template not found: ${name}`);
  }

  const manifest = parseManifest(await fileSystem.readFile(manifestPath), manifestPath);

  if (manifest.name !== name) {
    throw new Error(`Template manifest name "${manifest.name}" does not match "${name}"`);
  }

  if (manifest.files.length === 0) {
    throw new Error(`Template has no files: ${name}`);
  }

  const files = await Promise.all(
    manifest.files.map(async (file) => {
      if (!isSafeRelativePath(file.source) || !isSafeRelativePath(file.target)) {
        throw new Error(
          `Unsafe template path in ${manifestPath}: ${file.source} -> ${file.target}`,
        );
      }

      let contents: string;

      try {
        contents = await fileSystem.readFile(join(templateDirectory, file.source));
      } catch {
        throw new Error(`Template file not found: ${file.source}`);
      }

      return {
        contents,
        render: file.render !== false,
        source: file.source,
        target: file.target,
      };
    }),
  );

  return { description: manifest.description, files, name: manifest.name };
}

/**
 * Loads the shared feature template assets keyed by their relative template
 * path.
 *
 * @param rootDirectory Directory that contains templates.
 * @param fileSystem Filesystem adapter.
 * @returns Feature template contents keyed by path.
 */
export async function loadFeatureTemplates(
  rootDirectory: string,
  fileSystem: FileSystem,
): Promise<Record<string, string>> {
  const template = await loadTemplate(rootDirectory, 'features', fileSystem);

  return Object.fromEntries(template.files.map((file) => [file.target, file.contents]));
}
