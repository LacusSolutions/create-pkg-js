import pc from 'picocolors';

import { type AsciiArtRenderer, createFigletRenderer } from './lib/ascii-art';

const BANNER_TEXT = 'JS PKG';
const BANNER_SUBTITLE = 'scaffold JavaScript & TypeScript packages';

export interface BannerDependencies {
  asciiArt?: AsciiArtRenderer;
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
  const ascii = asciiArt.render(text);
  const colored = ascii
    .split('\n')
    .map((line) => pc.bold(pc.cyan(line)))
    .join('\n');

  return `${colored}\n${pc.dim(BANNER_SUBTITLE)}`;
}
