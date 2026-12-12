import { describe, expect, it } from 'bun:test';

import { renderBanner } from '../src/banner';
import { type AsciiArtRenderer, createFigletRenderer } from '../src/lib/ascii-art';
import { type Colors } from '../src/lib/colors';

const VERSION = '1.2.3';
const YEAR = 2026;
const FULL_TEXT = `create-js-pkg v${VERSION}`;
const NAME_TEXT = 'create-js-pkg';
const SHORT_TEXT = 'js-pkg';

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

const identityColors: Colors = {
  blue: (text): string => text,
  bold: (text): string => text,
  cyan: (text): string => text,
  dim: (text): string => text,
  green: (text): string => text,
};

interface AsciiArtCall {
  font: string | undefined;
  text: string;
}

interface SizedAsciiArt {
  calls: AsciiArtCall[];
  renderer: AsciiArtRenderer;
}

/**
 * Builds an ASCII-art renderer whose art has a fixed width per text.
 *
 * @param widths Width in columns for each text.
 * @returns The renderer and the calls it recorded.
 */
function createSizedAsciiArt(widths: Record<string, number>): SizedAsciiArt {
  const calls: AsciiArtCall[] = [];

  return {
    calls,
    renderer: {
      render: (text, options): string => {
        calls.push({ font: options?.font, text });

        return 'x'.repeat(widths[text] ?? 1);
      },
    },
  };
}

// Doom's measured widths for v1.0.0: 92 for the full line, 65 for the name.
const widths = {
  [FULL_TEXT]: 92,
  [NAME_TEXT]: 65,
  [SHORT_TEXT]: 41,
};

/**
 * Extracts the art line from a banner rendered with the sized fake.
 *
 * @param output Rendered banner.
 * @returns The first line, which holds the ASCII art, without centering
 *   padding.
 */
function artLine(output: string): string {
  return (output.split('\n')[0] ?? '').trimStart();
}

describe('renderBanner', () => {
  describe('when the default application name is used', () => {
    it('prints the full name and version', () => {
      expect(renderBanner(VERSION, { asciiArt, colors, year: YEAR })).toContain(
        'BOLD[create-js-pkg] DIM[v1.2.3]',
      );
    });

    it('prints the copyright line with the holder highlighted', () => {
      expect(renderBanner(VERSION, { asciiArt, colors, year: YEAR })).toContain(
        'DIM[© 2026] BOLD[Lacus Solutions]',
      );
    });

    it('prints the license on its own line', () => {
      expect(renderBanner(VERSION, { asciiArt, colors, year: YEAR })).toContain('DIM[MIT License]');
    });
  });

  describe('when an application name is provided', () => {
    it('prints that name instead', () => {
      expect(
        renderBanner(VERSION, { appName: 'demo-cli', asciiArt, colors, year: YEAR }),
      ).toContain('BOLD[demo-cli] DIM[v1.2.3]');
    });
  });

  describe('when colors and ASCII art are injected', () => {
    it('composes the art, an empty line, name, copyright, and license in order', () => {
      expect(renderBanner(VERSION, { asciiArt, colors, year: YEAR })).toBe(
        `BOLD[CYAN[ART:${FULL_TEXT}]]\n`
          + '\n'
          + `BOLD[create-js-pkg] DIM[v1.2.3]\n`
          + 'DIM[© 2026] BOLD[Lacus Solutions]\n'
          + 'DIM[MIT License]',
      );
    });
  });

  describe('when the terminal width is known', () => {
    it('centers the art and every text line', () => {
      const sized = createSizedAsciiArt(widths);
      const lines = renderBanner(VERSION, {
        asciiArt: sized.renderer,
        colors,
        year: YEAR,
        columns: 120,
      }).split('\n');

      expect(lines).toEqual([
        `${' '.repeat(14)}BOLD[CYAN[${'x'.repeat(92)}]]`,
        '',
        `${' '.repeat(50)}BOLD[create-js-pkg] DIM[v1.2.3]`,
        `${' '.repeat(49)}DIM[© 2026] BOLD[Lacus Solutions]`,
        `${' '.repeat(54)}DIM[MIT License]`,
      ]);
    });

    it('aligns every art line to the same left edge', () => {
      const output = renderBanner(VERSION, {
        asciiArt: { render: (): string => 'aaaa\n  bb\nc' },
        colors: identityColors,
        year: YEAR,
        columns: 12,
      });

      expect(output.split('\n').slice(0, 3)).toEqual(['    aaaa', '      bb', '    c']);
    });

    it('renders the full line when it fits', () => {
      const sized = createSizedAsciiArt(widths);
      const output = renderBanner(VERSION, {
        asciiArt: sized.renderer,
        colors,
        year: YEAR,
        columns: 120,
      });

      expect(artLine(output)).toBe(`BOLD[CYAN[${'x'.repeat(92)}]]`);
    });

    it('renders the full line at exactly its width', () => {
      const sized = createSizedAsciiArt(widths);
      const output = renderBanner(VERSION, {
        asciiArt: sized.renderer,
        colors,
        year: YEAR,
        columns: 92,
      });

      expect(artLine(output)).toBe(`BOLD[CYAN[${'x'.repeat(92)}]]`);
    });

    it('renders the name when the full line does not fit', () => {
      const sized = createSizedAsciiArt(widths);
      const output = renderBanner(VERSION, {
        asciiArt: sized.renderer,
        colors,
        year: YEAR,
        columns: 91,
      });

      expect(artLine(output)).toBe(`BOLD[CYAN[${'x'.repeat(65)}]]`);
    });

    it('renders the name at exactly its width', () => {
      const sized = createSizedAsciiArt(widths);
      const output = renderBanner(VERSION, {
        asciiArt: sized.renderer,
        colors,
        year: YEAR,
        columns: 65,
      });

      expect(artLine(output)).toBe(`BOLD[CYAN[${'x'.repeat(65)}]]`);
    });

    it('renders the short logo when the name does not fit', () => {
      const sized = createSizedAsciiArt(widths);
      const output = renderBanner(VERSION, {
        asciiArt: sized.renderer,
        colors,
        year: YEAR,
        columns: 64,
      });

      expect(artLine(output)).toBe(`BOLD[CYAN[${'x'.repeat(41)}]]`);
    });

    it('falls back to the short logo when even that does not fit', () => {
      const sized = createSizedAsciiArt(widths);
      const output = renderBanner(VERSION, {
        asciiArt: sized.renderer,
        colors,
        year: YEAR,
        columns: 10,
      });

      expect(artLine(output)).toBe(`BOLD[CYAN[${'x'.repeat(41)}]]`);
    });

    it('chooses by the rendered width, not the terminal column constant', () => {
      const sized = createSizedAsciiArt({ ...widths, [FULL_TEXT]: 93 });
      const output = renderBanner(VERSION, {
        asciiArt: sized.renderer,
        colors,
        year: YEAR,
        columns: 92,
      });

      expect(artLine(output)).toBe(`BOLD[CYAN[${'x'.repeat(65)}]]`);
    });
  });

  describe('when the terminal width is unknown', () => {
    it('assumes 80 columns and renders the name', () => {
      const sized = createSizedAsciiArt(widths);
      const output = renderBanner(VERSION, { asciiArt: sized.renderer, colors, year: YEAR });

      expect(artLine(output)).toBe(`BOLD[CYAN[${'x'.repeat(65)}]]`);
    });
  });

  describe('when it renders the art', () => {
    it('always requests the Doom font', () => {
      const sized = createSizedAsciiArt(widths);

      renderBanner(VERSION, { asciiArt: sized.renderer, colors, year: YEAR, columns: 120 });

      expect(sized.calls).toEqual([
        { font: 'Doom', text: FULL_TEXT },
        { font: 'Doom', text: NAME_TEXT },
        { font: 'Doom', text: SHORT_TEXT },
      ]);
    });
  });
});

describe('Doom banner widths', () => {
  const asciiArtRenderer = createFigletRenderer();

  function widthOf(text: string): number {
    return Math.max(
      ...asciiArtRenderer
        .render(text, { font: 'Doom' })
        .split('\n')
        .map((line) => line.length),
    );
  }

  it('renders the full line at 92 columns with v1.0.0', () => {
    expect(widthOf('create-js-pkg v1.0.0')).toBe(92);
  });

  it('renders the name at 65 columns', () => {
    expect(widthOf('create-js-pkg')).toBe(65);
  });

  it('selects the full line and the name at those thresholds', () => {
    const fullOutput = renderBanner('1.0.0', {
      asciiArt: asciiArtRenderer,
      colors: identityColors,
      columns: 92,
      year: YEAR,
    });
    const nameOutput = renderBanner('1.0.0', {
      asciiArt: asciiArtRenderer,
      colors: identityColors,
      columns: 91,
      year: YEAR,
    });

    expect(artOf(fullOutput)).toEqual(renderedArt('create-js-pkg v1.0.0'));
    expect(artOf(nameOutput)).toEqual(renderedArt('create-js-pkg'));
    expect(artOf(nameOutput)).not.toEqual(renderedArt('create-js-pkg v1.0.0'));
  });

  function artOf(output: string): string[] {
    const lines = output.split('\n');

    return lines.slice(0, lines.indexOf('')).map((line) => line.trim());
  }

  function renderedArt(text: string): string[] {
    return asciiArtRenderer
      .render(text, { font: 'Doom' })
      .split('\n')
      .map((line) => line.trim());
  }
});
