import figlet from 'figlet';

export interface AsciiArtOptions {
  font?: string;
}

/**
 * ASCII-art rendering the application needs.
 */
export interface AsciiArtRenderer {
  /**
   * Renders text as ASCII art.
   *
   * @param text Text to render.
   * @param options Font selection.
   * @returns The rendered art.
   */
  render: (text: string, options?: AsciiArtOptions) => string;
}

/**
 * Builds the ASCII-art renderer used by the executable.
 *
 * @returns A renderer backed by figlet.
 */
export function createFigletRenderer(): AsciiArtRenderer {
  return {
    render: (text, options = {}): string =>
      figlet.textSync(text, { font: options.font ?? 'Standard' }),
  };
}
