import { describe, expect, it } from 'bun:test';

import {
  categoriesInGroup,
  findCategory,
  parseHuskyHooksList,
  reactVersionSettings,
} from '../../../src/scaffold/features/catalog';
import { createDefaultFeatures } from '../../../src/scaffold/features/types';

describe('categories', () => {
  it('finds categories and grouped child categories', () => {
    expect(findCategory('unit-testing')?.members).toEqual([
      'node-test',
      'bun-test',
      'vitest',
      'jest',
    ]);
    expect(categoriesInGroup('git-workflow').map((category) => category.id)).toEqual([
      'git-hooks',
      'versioning',
    ]);
  });
});

describe('parseHuskyHooksList', () => {
  it('trims, deduplicates, and validates hooks', () => {
    expect(parseHuskyHooksList(' quality, commitlint, quality ')).toEqual([
      'quality',
      'commitlint',
    ]);
  });

  it('rejects unknown hook scripts', () => {
    expect(() => parseHuskyHooksList('pre-commit')).toThrow(
      'Unsupported Husky hook script "pre-commit"',
    );
  });
});

describe('reactVersionSettings', () => {
  it('selects automatic or classic settings from the minimum version', () => {
    expect(reactVersionSettings('19')).toMatchObject({
      classic: false,
      devRange: '^19.0.0',
      esbuildJsx: 'automatic',
      jsxOption: 'react-jsx',
      peerRange: '^19.0.0',
    });
    expect(reactVersionSettings('16.8')).toMatchObject({
      classic: true,
      devRange: '^16.8.0',
      esbuildJsx: 'transform',
      externals: ['react'],
      jsxOption: 'react',
      peerRange: '^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0',
    });
  });
});

describe('createDefaultFeatures', () => {
  it('derives the default test runner from the package manager', () => {
    expect(createDefaultFeatures('bun').testRunner).toBe('bun-test');
    expect(createDefaultFeatures('npm').testRunner).toBe('node-test');
    expect(createDefaultFeatures('pnpm').testRunner).toBe('node-test');
    expect(createDefaultFeatures('yarn').testRunner).toBe('node-test');
  });
});
