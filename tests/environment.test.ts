import { describe, expect, it } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  agentFromUserAgent,
  detectPackageManager,
  detectRuntime,
  invokerFor,
  shouldRelaunchWithBun,
} from '../src/environment';

describe('detectRuntime', () => {
  describe('when process versions include Bun', () => {
    it('reports Bun, even though a Node.js version is also present', () => {
      expect(detectRuntime({ bun: '1.4.5', node: '24.13.1' })).toEqual({
        name: 'bun',
        version: '1.4.5',
      });
    });
  });

  describe('when process versions have no Bun entry', () => {
    it('reports Node.js', () => {
      expect(detectRuntime({ node: '24.13.1' })).toEqual({
        name: 'node',
        version: '24.13.1',
      });
    });
  });
});

describe('agentFromUserAgent', () => {
  describe('when the user agent comes from npm', () => {
    it('returns npm', () => {
      expect(agentFromUserAgent('npm/11.8.0 node/v24.13.1 linux x64 workspaces/false')).toBe('npm');
    });
  });

  describe('when the user agent comes from bunx', () => {
    it('returns bun', () => {
      expect(agentFromUserAgent('bun/1.4.5 npm/? node/v24.13.1 linux x64')).toBe('bun');
    });
  });

  describe('when the user agent comes from pnpm', () => {
    it('returns pnpm', () => {
      expect(agentFromUserAgent('pnpm/10.18.0 npm/? node/v24.13.1 linux x64')).toBe('pnpm');
    });
  });

  describe('when the user agent comes from Yarn', () => {
    it('returns yarn', () => {
      expect(agentFromUserAgent('yarn/1.22.22 npm/? node/v24.13.1 linux x64')).toBe('yarn');
    });
  });

  describe('when the user agent is missing', () => {
    it('returns null', () => {
      expect(agentFromUserAgent(undefined)).toBeNull();
    });
  });

  describe('when the user agent names an unknown package manager', () => {
    it('returns null', () => {
      expect(agentFromUserAgent('unknown/1.0.0 node/v24.13.1')).toBeNull();
    });
  });
});

describe('shouldRelaunchWithBun', () => {
  describe('when Node.js was launched by bunx', () => {
    it('relaunches with Bun', () => {
      expect(
        shouldRelaunchWithBun({ node: '24.13.1' }, 'bun/1.4.5 npm/? node/v24.13.1 linux x64'),
      ).toBe(true);
    });
  });

  describe('when the process already runs on Bun', () => {
    it('does not relaunch', () => {
      expect(
        shouldRelaunchWithBun(
          { bun: '1.4.5', node: '24.13.1' },
          'bun/1.4.5 npm/? node/v24.13.1 linux x64',
        ),
      ).toBe(false);
    });
  });

  describe('when Node.js was launched by another package manager', () => {
    it('does not relaunch', () => {
      expect(
        shouldRelaunchWithBun(
          { node: '24.13.1' },
          'npm/11.8.0 node/v24.13.1 linux x64 workspaces/false',
        ),
      ).toBe(false);
    });
  });

  describe('when the user agent is missing', () => {
    it('does not relaunch', () => {
      expect(shouldRelaunchWithBun({ node: '24.13.1' }, undefined)).toBe(false);
    });
  });
});

describe('invokerFor', () => {
  describe('when the agent is known', () => {
    it.each([
      ['npm', 'npx create-js-pkg'],
      ['bun', 'bunx create-js-pkg'],
      ['pnpm', 'pnpm dlx create-js-pkg'],
      ['yarn', 'yarn dlx create-js-pkg'],
      ['deno', 'deno run -A npm:create-js-pkg'],
    ] as const)('maps %s to its command', (agent, expected) => {
      expect(invokerFor(agent)).toBe(expected);
    });
  });

  describe('when no agent was detected', () => {
    it('falls back to npx', () => {
      expect(invokerFor(null)).toBe('npx create-js-pkg');
    });
  });
});

describe('detectPackageManager', () => {
  describe('when the user agent is available', () => {
    it('uses it before looking at lockfiles', async () => {
      expect(
        await detectPackageManager({
          env: {},
          userAgent: 'bun/1.4.5 npm/? node/v24.13.1 linux x64',
        }),
      ).toEqual({ agent: 'bun', invoker: 'bunx create-js-pkg' });
    });
  });

  describe('when only a lockfile is available', () => {
    it('detects the package manager from the project directory', async () => {
      const directory = await mkdtemp(join(tmpdir(), 'create-js-pkg-'));

      try {
        await writeFile(join(directory, 'bun.lock'), '');

        expect(await detectPackageManager({ cwd: directory, env: {} })).toEqual({
          agent: 'bun',
          invoker: 'bunx create-js-pkg',
        });
      } finally {
        await rm(directory, { force: true, recursive: true });
      }
    });
  });
});
