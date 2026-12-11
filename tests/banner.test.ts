import { describe, expect, it } from 'bun:test';

import { renderBanner } from '../src/banner';
import { type Colors } from '../src/lib/colors';

const VERSION = '1.2.3';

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
  describe('when the default application name is used', () => {
    it('prints the full name and version', () => {
      expect(renderBanner(VERSION, { asciiArt, colors })).toContain(
        'BOLD[create-js-pkg] DIM[v1.2.3]',
      );
    });

    it('includes the subtitle', () => {
      expect(renderBanner(VERSION, { asciiArt, colors })).toContain(
        'DIM[scaffold JavaScript & TypeScript packages]',
      );
    });
  });

  describe('when an application name is provided', () => {
    it('prints that name instead', () => {
      expect(renderBanner(VERSION, { appName: 'demo-cli', asciiArt, colors })).toContain(
        'BOLD[demo-cli] DIM[v1.2.3]',
      );
    });
  });

  describe('when colors and ASCII art are injected', () => {
    it('composes the name, art, and subtitle in order', () => {
      expect(renderBanner(VERSION, { asciiArt, colors })).toBe(
        'BOLD[create-js-pkg] DIM[v1.2.3]\n'
          + 'BOLD[CYAN[ART:JS PKG]]\n'
          + 'DIM[scaffold JavaScript & TypeScript packages]',
      );
    });
  });
});
