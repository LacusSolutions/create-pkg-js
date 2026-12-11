import { consola } from 'consola';

/**
 * Logging operations the application needs from the terminal.
 */
export interface Logger {
  /**
   * Writes a boxed message to the output stream.
   */
  box: (message: string) => void;
  /**
   * Writes an error line to the error stream.
   */
  error: (message: string) => void;
  /**
   * Writes an informational line to the output stream.
   */
  info: (message: string) => void;
  /**
   * Writes a plain line to the output stream.
   */
  log: (message: string) => void;
  /**
   * Writes a success line to the output stream.
   */
  success: (message: string) => void;
  /**
   * Writes a warning line to the error stream.
   */
  warn: (message: string) => void;
}

/**
 * Builds the logger used by the executable.
 *
 * Plain lines go straight to stdout so ASCII art and underscores are not
 * reformatted as console markup; leveled messages use consola's formatting.
 *
 * @returns A logger backed by consola and stdout.
 */
export function createConsolaLogger(): Logger {
  return {
    box: (message): void => {
      consola.box(message);
    },
    error: (message): void => {
      consola.error(message);
    },
    info: (message): void => {
      consola.info(message);
    },
    log: (message): void => {
      process.stdout.write(`${message}\n`);
    },
    success: (message): void => {
      consola.success(message);
    },
    warn: (message): void => {
      consola.warn(message);
    },
  };
}
