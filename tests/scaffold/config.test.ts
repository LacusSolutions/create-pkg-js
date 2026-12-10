import { describe, expect, it } from 'bun:test';

import {
  directoryFromName,
  nameFromDirectory,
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

describe('directoryFromName', () => {
  it('uses the unscoped segment of a scoped name', () => {
    expect(directoryFromName('@scope/my-package')).toBe('my-package');
  });

  it('keeps an unscoped name', () => {
    expect(directoryFromName('my-package')).toBe('my-package');
  });
});
