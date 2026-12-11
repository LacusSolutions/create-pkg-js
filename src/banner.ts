import { type AsciiArtRenderer, createFigletRenderer } from './lib/ascii-art';
import { type Colors, createColors } from './lib/colors';

const APP_NAME = 'create-js-pkg';
const BANNER_FONT = 'Doom';
const BANNER_SUBTITLE = 'scaffold JavaScript & TypeScript packages';
const DEFAULT_COLUMNS = 80;
const SHORT_NAME_PREFIX = 'create-';

interface BannerCandidate {
  art: string;
  width: number;
}

/**
 * Measures the widest line of an ASCII art block.
 *
 * @param art Rendered ASCII art.
 * @returns The width in columns.
 */
function measureWidth(art: string): number {
  return Math.max(...art.split('\n').map((line) => line.length));
}

/**
 * Derives the short logo text from the application name.
 *
 * @param appName Full application name, e.g. `create-js-pkg`.
 * @returns The name without the `create-` prefix, e.g. `js-pkg`.
 */
function shortenAppName(appName: string): string {
  return appName.startsWith(SHORT_NAME_PREFIX) ? appName.slice(SHORT_NAME_PREFIX.length) : appName;
}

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
  /**
   * Terminal width in columns. When omitted or unknown, 80 columns are assumed.
   */
  columns?: number;
}

/**
 * Renders the banner shown when the CLI starts.
 *
 * The ASCII art adapts to the terminal width: it renders the name and version
 * when they fit, the name alone when only that fits, and the short `js-pkg`
 * logo otherwise.
 *
 * @param version Package version displayed next to the application name.
 * @param options Application name, terminal width, and rendering resources.
 * @returns The name, adaptive ASCII art, and subtitle.
 */
export function renderBanner(version: string, options: BannerOptions = {}): string {
  const appName = options.appName ?? APP_NAME;
  const asciiArt = options.asciiArt ?? createFigletRenderer();
  const colors = options.colors ?? createColors();
  const columns = options.columns ?? DEFAULT_COLUMNS;
  const texts = [...new Set([`${appName} v${version}`, appName, shortenAppName(appName)])];
  const candidates: BannerCandidate[] = texts.map((text) => {
    const art = asciiArt.render(text, { font: BANNER_FONT });

    return { art, width: measureWidth(art) };
  });
  const candidate =
    candidates.find(({ width }) => width <= columns) ?? candidates[candidates.length - 1];
  const colored = candidate.art
    .split('\n')
    .map((line) => colors.bold(colors.cyan(line)))
    .join('\n');

  return `${colors.bold(appName)} ${colors.dim(`v${version}`)}\n${colored}\n${colors.dim(
    BANNER_SUBTITLE,
  )}`;
}
