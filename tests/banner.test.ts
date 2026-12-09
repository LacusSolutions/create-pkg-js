import { describe, expect, it } from 'bun:test';
import figlet from 'figlet';

import { renderBanner } from '../src/banner';

describe('renderBanner', () => {
  describe('when the default text is used', () => {
    it('renders the ASCII art of the package name', () => {
      const [firstArtLine = ''] = figlet
        .textSync('JS PKG')
        .split('\n')
        .filter((line) => line.trim() !== '');

      expect(firstArtLine).not.toBe('');
      expect(renderBanner()).toContain(firstArtLine);
    });

    it('includes the subtitle', () => {
      expect(renderBanner()).toContain('scaffold JavaScript');
    });
  });

  describe('when custom text is provided', () => {
    it('renders the custom ASCII art', () => {
      const [firstArtLine = ''] = figlet
        .textSync('HI')
        .split('\n')
        .filter((line) => line.trim() !== '');

      expect(renderBanner('HI')).toContain(firstArtLine);
    });
  });
});
