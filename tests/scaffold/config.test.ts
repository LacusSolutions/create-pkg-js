import { describe, expect, it } from 'bun:test';
import { resolve } from 'node:path';

import {
  nameFromDirectory,
  resolveTargetDirectory,
  suggestedPackageName,
  validatePackageName,
} from '../../src/scaffold/config';

describe('validatePackageName', () => {
  describe('when the name is valid', () => {
    it.each(['my-package', 'pkg.js', 'a_b', '@scope/pkg', '@scope/my-pkg', '0package'] as const)(
      'accepts %s',
      (name) => {
        expect(validatePackageName(name)).toBeNull();
      },
    );
  });

  describe('when the name is invalid', () => {
    it('rejects an empty name', () => {
      expect(validatePackageName('')).toBe('Package name is required.');
    });

    it('rejects uppercase characters', () => {
      expect(validatePackageName('MyPackage')).toContain('lowercase');
    });

    it('rejects a leading dot', () => {
      expect(validatePackageName('.package')).toContain('lowercase');
    });

    it('rejects spaces', () => {
      expect(validatePackageName('my package')).toContain('lowercase');
    });

    it('rejects a scope without a name', () => {
      expect(validatePackageName('@scope/')).toContain('lowercase');
    });

    it('rejects names longer than 214 characters', () => {
      expect(validatePackageName('a'.repeat(215))).toBe(
        'Package name must be at most 214 characters.',
      );
    });
  });
});

describe('nameFromDirectory', () => {
  it('uses the last directory segment', () => {
    expect(nameFromDirectory('/tmp/packages/my-package')).toBe('my-package');
  });

  it('ignores a trailing separator', () => {
    expect(nameFromDirectory('/tmp/packages/my-package/')).toBe('my-package');
  });
});

describe('suggestedPackageName', () => {
  it('normalizes the deepest path segment', () => {
    expect(suggestedPackageName('foo/Bar Baz')).toBe('bar-baz');
  });

  it('removes accents', () => {
    expect(suggestedPackageName('/tmp/pacote-Ação')).toBe('pacote-acao');
  });

  it('collapses separators and trims their edges', () => {
    expect(suggestedPackageName('/tmp/__my...package__')).toBe('my...package');
  });

  it('removes invalid punctuation', () => {
    expect(suggestedPackageName('/tmp/My Package!')).toBe('my-package');
  });

  it('returns an empty string when nothing usable remains', () => {
    expect(suggestedPackageName('/tmp/___')).toBe('');
  });
});

describe('resolveTargetDirectory', () => {
  it('uses the current directory when none is given', () => {
    expect(resolveTargetDirectory('/work')).toBe(resolve('/work'));
  });

  it('resolves the given directory against the working directory', () => {
    expect(resolveTargetDirectory('/work', 'foo/Bar Baz')).toBe(resolve('/work', 'foo/Bar Baz'));
  });

  it('keeps an absolute directory', () => {
    expect(resolveTargetDirectory('/work', '/tmp/my-package')).toBe(resolve('/tmp/my-package'));
  });
});
