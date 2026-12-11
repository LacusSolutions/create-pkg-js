import { describe, expect, it } from 'bun:test';

import { PACKAGE_JSON_PATH } from '../src/paths';
import { readPackageVersion } from '../src/version';
import { createFakeFileSystem, type FakeFileSystem } from './helpers/fakes';

function fileSystemWith(contents: string): FakeFileSystem {
  return createFakeFileSystem({ files: { [PACKAGE_JSON_PATH]: contents } });
}

describe('readPackageVersion', () => {
  describe('when the manifest has a version', () => {
    it('returns it', async () => {
      expect(await readPackageVersion(fileSystemWith('{"version":"1.2.3"}'))).toBe('1.2.3');
    });
  });

  describe('when the manifest is invalid JSON', () => {
    it('rejects with the manifest path', async () => {
      await expect(readPackageVersion(fileSystemWith('{'))).rejects.toThrow(
        `Invalid package manifest: ${PACKAGE_JSON_PATH}`,
      );
    });
  });

  describe('when the manifest has no string version', () => {
    it('rejects with the manifest path', async () => {
      await expect(readPackageVersion(fileSystemWith('{}'))).rejects.toThrow(
        `Package manifest has no version: ${PACKAGE_JSON_PATH}`,
      );
    });
  });

  describe('when the manifest cannot be read', () => {
    it('rejects with the read error', async () => {
      await expect(readPackageVersion(createFakeFileSystem())).rejects.toThrow(PACKAGE_JSON_PATH);
    });
  });
});
