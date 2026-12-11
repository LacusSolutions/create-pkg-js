/**
 * Terminal capabilities the application needs.
 */
export interface Terminal {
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
 * @param stream Stream whose `columns` property is read; defaults to stdout.
 * @returns Terminal capabilities backed by the stream.
 */
export function createTerminal(stream: { columns?: number } = process.stdout): Terminal {
  return {
    columns: () => stream.columns,
  };
}
