const CLEAR_SCREEN = '\x1b[2J\x1b[3J\x1b[H';

interface TerminalStream {
  columns?: number;
  write?: (text: string) => unknown;
}

/**
 * Terminal capabilities the application needs.
 */
export interface Terminal {
  /**
   * Clears the visible screen and the scrollback, moving the cursor home.
   */
  clear: () => void;
  /**
   * Reads the terminal width in columns.
   *
   * @returns The column count, or `undefined` when the stream does not report
   *   one (for example when output is piped).
   */
  columns: () => number | undefined;
}

/**
 * Builds the terminal adapter used by the executable.
 *
 * @param stream Stream written to and read from; defaults to stdout.
 * @returns Terminal capabilities backed by the stream.
 */
export function createTerminal(stream: TerminalStream = process.stdout): Terminal {
  return {
    clear: (): void => {
      stream.write?.(CLEAR_SCREEN);
    },
    columns: () => stream.columns,
  };
}
