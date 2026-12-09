import figlet from 'figlet';
import pc from 'picocolors';

const BANNER_TEXT = 'JS PKG';
const BANNER_SUBTITLE = 'scaffold JavaScript & TypeScript packages';

/**
 * Renders the ASCII-art banner shown when the CLI starts.
 *
 * @param text Text used to build the ASCII art.
 * @returns The colored banner followed by the subtitle.
 */
export function renderBanner(text: string = BANNER_TEXT): string {
  const ascii = figlet.textSync(text, { font: 'Standard' });
  const colored = ascii
    .split('\n')
    .map((line) => pc.bold(pc.cyan(line)))
    .join('\n');

  return `${colored}\n${pc.dim(BANNER_SUBTITLE)}`;
}
