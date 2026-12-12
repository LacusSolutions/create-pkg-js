import { type AsciiArtRenderer, createFigletRenderer } from './lib/ascii-art';
import { type Colors, createColors } from './lib/colors';

const APP_NAME = 'create-js-pkg';
const BANNER_FONT = 'Doom';
const COPYRIGHT_HOLDER = 'Lacus Solutions';
const DEFAULT_COLUMNS = 80;
const LICENSE = 'MIT';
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
   * Application name shown below the art.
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
  /**
   * Year shown in the copyright line.
   */
  year: number;
}

/**
 * Computes the leading padding that centers a line in the terminal.
 *
 * @param columns Terminal width, or `undefined` when it is not reported.
 * @param plainLength Visible length of the line without color codes.
 * @returns The padding, or an empty string when width is unknown.
 */
function paddingFor(columns: number | undefined, plainLength: number): string {
  if (columns === undefined) {
    return '';
  }

  return ' '.repeat(Math.max(0, Math.floor((columns - plainLength) / 2)));
}

/**
 * Centers a rendered line within the terminal width.
 *
 * Padding is calculated from the visible text length, so ANSI color codes do
 * not skew the result. Lines are left-aligned when the width is unknown, since
 * there is nothing to center against.
 *
 * @param text Rendered line, possibly with ANSI colors.
 * @param plainLength Visible length of the line without color codes.
 * @param columns Terminal width, or `undefined` when it is not reported.
 * @returns The line with leading padding, or unchanged when width is unknown.
 */
function centerLine(text: string, plainLength: number, columns: number | undefined): string {
  return `${paddingFor(columns, plainLength)}${text}`;
}

/**
 * Renders the heading shown when the CLI starts.
 *
 * The ASCII art adapts to the terminal width: it renders the name and version
 * when they fit, the name alone when only that fits, and the short `js-pkg`
 * logo otherwise. When the terminal reports its width, the art and text lines
 * are centered; otherwise they stay left-aligned. An empty line separates the
 * art from the plain-text name and version, the copyright line, and the
 * license.
 *
 * @param version Package version displayed next to the application name.
 * @param options Application name, terminal width, year, and rendering
 *   resources.
 * @returns The adaptive ASCII art, an empty line, the plain-text name and
 *   version, the copyright line, and the license.
 */
export function renderBanner(version: string, options: BannerOptions): string {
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
  const artLines = candidate.art.split('\n').map((line) => line.trimEnd());
  const artPadding = paddingFor(options.columns, measureWidth(artLines.join('\n')));
  const colored = artLines
    .map((line) => `${artPadding}${colors.bold(colors.cyan(line))}`)
    .join('\n');
  const name = `${appName} v${version}`;
  const copyright = `© ${options.year} ${COPYRIGHT_HOLDER}`;
  const license = `${LICENSE} License`;

  return [
    colored,
    '',
    centerLine(
      `${colors.bold(appName)} ${colors.dim(`v${version}`)}`,
      name.length,
      options.columns,
    ),
    centerLine(
      `${colors.dim(`© ${options.year}`)} ${colors.bold(COPYRIGHT_HOLDER)}`,
      copyright.length,
      options.columns,
    ),
    centerLine(colors.dim(license), license.length, options.columns),
  ].join('\n');
}
