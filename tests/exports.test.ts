import { describe, expect, it } from 'bun:test';

import * as cliPackage from '../src';

const PUBLIC_EXPORTS = [
  'HELP_TEXT',
  'agentFromUserAgent',
  'createDefaultIO',
  'detectPackageManager',
  'detectRuntime',
  'formatRuntime',
  'invokerFor',
  'parseArgs',
  'renderBanner',
  'run',
];

describe('public exports', () => {
  it('exposes every public symbol', () => {
    PUBLIC_EXPORTS.forEach((name) => {
      expect((cliPackage as Record<string, unknown>)[name]).toBeDefined();
    });
  });

  it('does not expose a default export', () => {
    expect('default' in cliPackage).toBe(false);
  });

  it('exports exactly the public API', () => {
    expect(Object.keys(cliPackage).sort()).toEqual([...PUBLIC_EXPORTS].sort());
  });
});
