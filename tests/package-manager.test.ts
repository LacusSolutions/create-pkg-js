import { describe, expect, it } from 'bun:test';

import {
  defaultPackageManager,
  isSupportedPackageManager,
  normalizePackageManager,
  resolvePackageManager,
  resolveTestCommand,
} from '../src/package-manager';

const BUN_RUNTIME = { name: 'bun', version: '1.4.5' } as const;
const NODE_RUNTIME = { name: 'node', version: '24.13.1' } as const;

describe('isSupportedPackageManager', () => {
  describe('when the value is supported', () => {
    it.each(['bun', 'npm', 'pnpm', 'yarn'] as const)('accepts %s', (value) => {
      expect(isSupportedPackageManager(value)).toBe(true);
    });
  });

  describe('when the value is not supported', () => {
    it.each(['deno', 'npm@11', '', 'NPM'] as const)('rejects %s', (value) => {
      expect(isSupportedPackageManager(value)).toBe(false);
    });
  });
});

describe('normalizePackageManager', () => {
  describe('when the agent is a supported manager or alias', () => {
    it.each([
      ['bun', 'bun'],
      ['npm', 'npm'],
      ['pnpm', 'pnpm'],
      ['pnpm@6', 'pnpm'],
      ['pnpm-rush', 'pnpm'],
      ['yarn', 'yarn'],
      ['yarn@berry', 'yarn'],
    ] as const)('maps %s to %s', (agent, expected) => {
      expect(normalizePackageManager(agent)).toBe(expected);
    });
  });

  describe('when the agent is unsupported or missing', () => {
    it('returns null for Deno', () => {
      expect(normalizePackageManager('deno')).toBeNull();
    });

    it('returns null when no agent was detected', () => {
      expect(normalizePackageManager(null)).toBeNull();
    });
  });
});

describe('defaultPackageManager', () => {
  it('uses Bun on Bun', () => {
    expect(defaultPackageManager(BUN_RUNTIME)).toBe('bun');
  });

  it('uses npm on Node.js', () => {
    expect(defaultPackageManager(NODE_RUNTIME)).toBe('npm');
  });
});

describe('resolvePackageManager', () => {
  describe('when a manager is requested', () => {
    it('wins over the detected agent and the runtime', () => {
      expect(
        resolvePackageManager({
          detectedAgent: 'pnpm',
          requested: 'yarn',
          runtime: BUN_RUNTIME,
        }),
      ).toBe('yarn');
    });
  });

  describe('when the detected agent is supported', () => {
    it('uses the detected agent', () => {
      expect(
        resolvePackageManager({
          detectedAgent: 'pnpm@6',
          runtime: NODE_RUNTIME,
        }),
      ).toBe('pnpm');
    });
  });

  describe('when the detected agent is missing or unsupported', () => {
    it('falls back to Bun on Bun', () => {
      expect(resolvePackageManager({ detectedAgent: null, runtime: BUN_RUNTIME })).toBe('bun');
    });

    it('falls back to npm on Node.js', () => {
      expect(resolvePackageManager({ detectedAgent: 'deno', runtime: NODE_RUNTIME })).toBe('npm');
    });
  });
});

describe('resolveTestCommand', () => {
  it('uses bun test on Bun', () => {
    expect(resolveTestCommand(BUN_RUNTIME)).toBe('bun test');
  });

  it('uses node --test on Node.js', () => {
    expect(resolveTestCommand(NODE_RUNTIME)).toBe('node --test');
  });
});
