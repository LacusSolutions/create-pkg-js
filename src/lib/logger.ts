import { consola } from 'consola';

/**
 * Logging operations the application needs from the terminal.
 */
export interface Logger {
  /**
   * Writes an error line to the error stream.
   */
  error: (message: string) => void;
  /**
   * Writes a plain line to the output stream.
   */
  log: (message: string) => void;
}

/**
 * Builds the logger used by the executable.
 *
 * @returns A logger backed by consola.
 */
export function createConsolaLogger(): Logger {
  return {
    error: (message): void => {
      consola.error(message);
    },
    log: (message): void => {
      consola.log(message);
    },
  };
}
