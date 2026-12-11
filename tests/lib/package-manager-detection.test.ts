import { describe, expect, it } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createPackageManagerDetector } from '../../src/lib/package-manager-detection';

describe('createPackageManagerDetector', () => {
  describe('agentFromUserAgent', () => {
    describe('when the user agent comes from npm', () => {
      it('returns npm', () => {
        expect(
          createPackageManagerDetector().agentFromUserAgent(
            'npm/11.8.0 node/v24.13.1 linux x64 workspaces/false',
          ),
        ).toBe('npm');
      });
    });

    describe('when the user agent comes from bunx', () => {
      it('returns bun', () => {
        expect(
          createPackageManagerDetector().agentFromUserAgent(
            'bun/1.4.5 npm/? node/v24.13.1 linux x64',
          ),
        ).toBe('bun');
      });
    });

    describe('when the user agent comes from pnpm', () => {
      it('returns pnpm', () => {
        expect(
          createPackageManagerDetector().agentFromUserAgent(
            'pnpm/10.18.0 npm/? node/v24.13.1 linux x64',
          ),
        ).toBe('pnpm');
      });
    });

    describe('when the user agent comes from Yarn', () => {
      it('returns yarn', () => {
        expect(
          createPackageManagerDetector().agentFromUserAgent(
            'yarn/1.22.22 npm/? node/v24.13.1 linux x64',
          ),
        ).toBe('yarn');
      });
    });

    describe('when the user agent is missing', () => {
      it('returns null', () => {
        expect(createPackageManagerDetector().agentFromUserAgent(undefined)).toBeNull();
      });
    });

    describe('when the user agent names an unknown package manager', () => {
      it('returns null', () => {
        expect(
          createPackageManagerDetector().agentFromUserAgent('unknown/1.0.0 node/v24.13.1'),
        ).toBeNull();
      });
    });
  });

  describe('detectAgent', () => {
    describe('when the directory has a supported lockfile', () => {
      it('detects the agent from the lockfile', async () => {
        const directory = await mkdtemp(join(tmpdir(), 'create-js-pkg-detector-'));

        try {
          await writeFile(join(directory, 'bun.lock'), '');

          expect(await createPackageManagerDetector().detectAgent({ cwd: directory })).toBe('bun');
        } finally {
          await rm(directory, { force: true, recursive: true });
        }
      });
    });
  });
});
