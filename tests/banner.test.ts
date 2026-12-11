import { describe, expect, it } from 'bun:test';

import { renderBanner } from '../src/banner';

const asciiArt = {
  render: (text: string): string => `ART:${text}`,
};

describe('renderBanner', () => {
  describe('when the default text is used', () => {
    it('renders the ASCII art of the package name', () => {
      expect(renderBanner(undefined, { asciiArt })).toContain('ART:JS PKG');
    });

    it('includes the subtitle', () => {
      expect(renderBanner(undefined, { asciiArt })).toContain('scaffold JavaScript');
    });
  });

  describe('when custom text is provided', () => {
    it('renders the custom ASCII art', () => {
      expect(renderBanner('HI', { asciiArt })).toContain('ART:HI');
    });
  });
});
