import ora from 'ora';

export interface SpinnerOptions {
  /**
   * Forces the spinner on or off regardless of the terminal.
   */
  isEnabled?: boolean;
  /**
   * Suppresses the spinner and its text entirely.
   */
  isSilent?: boolean;
  /**
   * Initial text displayed next to the spinner.
   */
  text?: string;
}

/**
 * A running spinner the application can start and settle.
 */
export interface Spinner {
  /**
   * Stops the spinner and reports a failure.
   */
  fail: (text?: string) => void;
  /**
   * Starts the spinner, optionally replacing its text.
   */
  start: (text?: string) => void;
  /**
   * Stops the spinner without a status symbol.
   */
  stop: () => void;
  /**
   * Stops the spinner and reports success.
   */
  succeed: (text?: string) => void;
}

/**
 * Spinner creation the application needs.
 */
export interface SpinnerFactory {
  /**
   * Creates a spinner for one operation.
   *
   * @param options Visibility and initial text.
   * @returns The spinner handle.
   */
  create: (options?: SpinnerOptions) => Spinner;
}

/**
 * Builds the spinner factory used by the executable.
 *
 * @returns A factory backed by ora.
 */
export function createOraSpinnerFactory(): SpinnerFactory {
  return {
    create: (options = {}): Spinner => {
      const spinner = ora({
        isEnabled: options.isEnabled,
        isSilent: options.isSilent,
        text: options.text,
      });

      return {
        fail: (text): void => {
          spinner.fail(text);
        },
        start: (text): void => {
          spinner.start(text);
        },
        stop: (): void => {
          spinner.stop();
        },
        succeed: (text): void => {
          spinner.succeed(text);
        },
      };
    },
  };
}
