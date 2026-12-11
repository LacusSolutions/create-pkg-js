import { describe, expect, it } from 'bun:test';
import figlet from 'figlet';

import { createFigletRenderer } from '../../src/lib/ascii-art';

describe('createFigletRenderer', () => {
  describe('when no font is provided', () => {
    it('renders with the Standard font', () => {
      expect(createFigletRenderer().render('JS PKG')).toBe(
        figlet.textSync('JS PKG', { font: 'Standard' }),
      );
    });
  });

  describe('when a font is provided', () => {
    it('renders with that font', () => {
      expect(createFigletRenderer().render('HI', { font: 'Slant' })).toBe(
        figlet.textSync('HI', { font: 'Slant' }),
      );
    });
  });
});
