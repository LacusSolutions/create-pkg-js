import { describe, expect, it } from 'bun:test';

import { renderBanner } from '../src/banner';
import { type Colors } from '../src/lib/colors';

const asciiArt = {
  render: (text: string): string => `ART:${text}`,
};

const colors: Colors = {
  blue: (text): string => `BLUE[${text}]`,
  bold: (text): string => `BOLD[${text}]`,
  cyan: (text): string => `CYAN[${text}]`,
  dim: (text): string => `DIM[${text}]`,
  green: (text): string => `GREEN[${text}]`,
};

describe('renderBanner', () => {
  describe('when the default text is used', () => {
    it('renders the ASCII art of the package name', () => {
      expect(renderBanner(undefined, { asciiArt, colors })).toContain('ART:JS PKG');
    });

    it('includes the subtitle', () => {
      expect(renderBanner(undefined, { asciiArt, colors })).toContain(
        'DIM[scaffold JavaScript & TypeScript packages]',
      );
    });
  });

  describe('when custom text is provided', () => {
    it('renders the custom ASCII art', () => {
      expect(renderBanner('HI', { asciiArt, colors })).toContain('ART:HI');
    });
  });

  describe('when colors are injected', () => {
    it('applies cyan then bold to every art line', () => {
      expect(renderBanner('HI', { asciiArt, colors })).toBe(
        'BOLD[CYAN[ART:HI]]\nDIM[scaffold JavaScript & TypeScript packages]',
      );
    });
  });
});
