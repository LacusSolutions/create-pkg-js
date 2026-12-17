import {
  type PromptConfirmOptions,
  type PromptMultiSelectOptions,
  type PromptSelectOptions,
  type PromptTextOptions,
} from './lib/prompts';

export type {
  PromptChoice,
  PromptConfirmOptions,
  PromptMultiSelectOptions,
  PromptSelectOptions,
  PromptTextOptions,
} from './lib/prompts';

/**
 * Terminal I/O the interaction flow needs, injectable for testing.
 */
export interface CliIO {
  /**
   * Whether both stdin and stdout are attached to a terminal.
   */
  isInteractive: boolean;
  /**
   * Writes a line to the output.
   */
  print: (message: string) => void;
  /**
   * Asks the user to confirm or deny a statement.
   */
  promptConfirm: (options: PromptConfirmOptions) => Promise<boolean>;
  /**
   * Asks the user to choose zero or more values from a list.
   */
  promptMultiSelect: <T extends string>(options: PromptMultiSelectOptions<T>) => Promise<T[]>;
  /**
   * Asks the user to choose one value from a list.
   */
  promptSelect: <T extends string>(options: PromptSelectOptions<T>) => Promise<T>;
  /**
   * Asks the user for free-form text.
   */
  promptText: (options: PromptTextOptions) => Promise<string>;
  /**
   * Writes a warning line to the output.
   */
  warn: (message: string) => void;
}
