import { type FileSystem } from './lib/filesystem';
import { PACKAGE_JSON_PATH } from './paths';

/**
 * Reads the version from the package manifest shipped with the CLI.
 *
 * @param fileSystem Filesystem adapter.
 * @returns The `version` field of `package.json`.
 * @throws {Error} When the manifest is missing, invalid, or has no version.
 */
export async function readPackageVersion(fileSystem: FileSystem): Promise<string> {
  const contents = await fileSystem.readFile(PACKAGE_JSON_PATH);
  let manifest: unknown;

  try {
    manifest = JSON.parse(contents);
  } catch {
    throw new Error(`Invalid package manifest: ${PACKAGE_JSON_PATH}`);
  }

  if (
    typeof manifest !== 'object'
    || manifest === null
    || typeof (manifest as { version?: unknown }).version !== 'string'
  ) {
    throw new Error(`Package manifest has no version: ${PACKAGE_JSON_PATH}`);
  }

  return (manifest as { version: string }).version;
}
