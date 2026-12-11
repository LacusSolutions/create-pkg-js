import { type AsciiArtRenderer, createFigletRenderer } from './lib/ascii-art';
import { type Colors, createColors } from './lib/colors';

const APP_NAME = 'create-js-pkg';
const BANNER_TEXT = 'JS PKG';
const BANNER_SUBTITLE = 'scaffold JavaScript & TypeScript packages';

export interface BannerOptions {
  /**
   * Application name shown above the art.
   */
  appName?: string;
  /**
   * ASCII-art renderer, injectable for testing.
   */
  asciiArt?: AsciiArtRenderer;
  /**
   * Color palette, injectable for testing.
   */
  colors?: Colors;
}

/**
 * Renders the banner shown when the CLI starts.
 *
 * @param version Package version displayed next to the application name.
 * @param options Application name and rendering resources.
 * @returns The name, ASCII art, and subtitle.
 */
export function renderBanner(version: string, options: BannerOptions = {}): string {
  const appName = options.appName ?? APP_NAME;
  const asciiArt = options.asciiArt ?? createFigletRenderer();
  const colors = options.colors ?? createColors();
  const ascii = asciiArt.render(BANNER_TEXT);
  const colored = ascii
    .split('\n')
    .map((line) => colors.bold(colors.cyan(line)))
    .join('\n');

  return `${colors.bold(appName)} ${colors.dim(`v${version}`)}\n${colored}\n${colors.dim(
    BANNER_SUBTITLE,
  )}`;
}
