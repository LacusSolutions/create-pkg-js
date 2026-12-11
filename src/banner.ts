import { type AsciiArtRenderer, createFigletRenderer } from './lib/ascii-art';
import { type Colors, createColors } from './lib/colors';

const BANNER_TEXT = 'JS PKG';
const BANNER_SUBTITLE = 'scaffold JavaScript & TypeScript packages';

export interface BannerDependencies {
  asciiArt?: AsciiArtRenderer;
  colors?: Colors;
}

/**
 * Renders the ASCII-art banner shown when the CLI starts.
 *
 * @param text Text used to build the ASCII art.
 * @param dependencies Rendering resources, injectable for testing.
 * @returns The colored banner followed by the subtitle.
 */
export function renderBanner(
  text: string = BANNER_TEXT,
  dependencies: BannerDependencies = {},
): string {
  const asciiArt = dependencies.asciiArt ?? createFigletRenderer();
  const colors = dependencies.colors ?? createColors();
  const ascii = asciiArt.render(text);
  const colored = ascii
    .split('\n')
    .map((line) => colors.bold(colors.cyan(line)))
    .join('\n');

  return `${colored}\n${colors.dim(BANNER_SUBTITLE)}`;
}
