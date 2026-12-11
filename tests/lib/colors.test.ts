import { describe, expect, it } from 'bun:test';
import { stripVTControlCharacters } from 'node:util';

import { createColors } from '../../src/lib/colors';

describe('createColors', () => {
  describe('when a color is applied', () => {
    it.each(['blue', 'bold', 'cyan', 'dim', 'green'] as const)(
      'keeps the original text for %s',
      (color) => {
        expect(stripVTControlCharacters(createColors()[color]('text'))).toBe('text');
      },
    );
  });
});
