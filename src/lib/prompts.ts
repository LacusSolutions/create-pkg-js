import { confirm, isCancel, multiselect, select, text } from '@clack/prompts';

export interface PromptChoice<T extends string> {
  description?: string;
  name: string;
  value: T;
}

export interface PromptConfirmOptions {
  default?: boolean;
  message: string;
}

export interface PromptSelectOptions<T extends string> {
  choices: ReadonlyArray<PromptChoice<T>>;
  default?: T;
  message: string;
}

export interface PromptMultiSelectOptions<T extends string> {
  choices: ReadonlyArray<PromptChoice<T>>;
  default?: readonly T[];
  message: string;
}

export interface PromptTextOptions {
  /**
   * Starting value shown in the input area, editable and erasable by the user.
   */
  default?: string;
  message: string;
  validate?: (value: string) => string | true;
}

/**
 * Prompting operations the application needs from the terminal.
 */
export interface Prompter {
  /**
   * Asks the user to confirm or deny a statement.
   */
  confirm: (options: PromptConfirmOptions) => Promise<boolean>;
  /**
   * Asks the user to choose zero or more values from a list.
   */
  multiselect: <T extends string>(options: PromptMultiSelectOptions<T>) => Promise<T[]>;
  /**
   * Asks the user to choose one value from a list.
   */
  select: <T extends string>(options: PromptSelectOptions<T>) => Promise<T>;
  /**
   * Asks the user for free-form text.
   */
  text: (options: PromptTextOptions) => Promise<string>;
}

/**
 * The select options accepted by the clack prompt, derived from its signature.
 */
type SelectChoices<T extends string> = Parameters<typeof select<T>>[0]['options'];
type MultiSelectChoices<T extends string> = Parameters<typeof multiselect<T>>[0]['options'];

/**
 * Clack prompt functions, injectable for testing.
 */
export interface ClackPromptFunctions {
  confirm: typeof confirm;
  multiselect: typeof multiselect;
  select: typeof select;
  text: typeof text;
}

/**
 * Returns a prompt answer, turning a user cancellation into an error.
 *
 * @param answer Value returned by a clack prompt.
 * @returns The answer when the prompt completed.
 * @throws {Error} When the user cancels the prompt.
 */
function unwrapPrompt<T>(answer: symbol | T): Exclude<T, symbol> {
  if (isCancel(answer)) {
    throw new Error('Operation cancelled.');
  }

  return answer as Exclude<T, symbol>;
}

/**
 * Builds the prompter used by the executable.
 *
 * @param prompts Clack prompt functions, injectable for testing.
 * @returns Prompting operations backed by `@clack/prompts`.
 */
export function createClackPrompter(prompts: Partial<ClackPromptFunctions> = {}): Prompter {
  const {
    confirm: confirmPrompt,
    multiselect: multiselectPrompt,
    select: selectPrompt,
    text: textPrompt,
  } = {
    confirm,
    multiselect,
    select,
    text,
    ...prompts,
  };

  return {
    confirm: async (options): Promise<boolean> =>
      unwrapPrompt(
        await confirmPrompt({ initialValue: options.default, message: options.message }),
      ),
    select: async <T extends string>(options: PromptSelectOptions<T>): Promise<T> =>
      unwrapPrompt(
        await selectPrompt<T>({
          initialValue: options.default,
          message: options.message,
          options: options.choices.map((choice) => ({
            hint: choice.description,
            label: choice.name,
            value: choice.value,
          })) as SelectChoices<T>,
        }),
      ),
    multiselect: async <T extends string>(options: PromptMultiSelectOptions<T>): Promise<T[]> =>
      unwrapPrompt(
        await multiselectPrompt<T>({
          initialValues: options.default,
          message: options.message,
          options: options.choices.map((choice) => ({
            hint: choice.description,
            label: choice.name,
            value: choice.value,
          })) as unknown as MultiSelectChoices<T>,
          required: false,
        }),
      ),
    text: async (options): Promise<string> => {
      const { validate } = options;
      const answer = unwrapPrompt(
        await textPrompt({
          initialValue: options.default,
          message: options.message,
          validate:
            validate === undefined
              ? undefined
              : (value): string | undefined => {
                  const result = validate((value ?? '').trim());

                  return result === true ? undefined : result;
                },
        }),
      );

      return answer.trim();
    },
  };
}
