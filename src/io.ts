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

export interface PromptTextOptions {
  default?: string;
  message: string;
  validate?: (value: string) => string | true;
}

export interface CliIO {
  isInteractive: boolean;
  print: (message: string) => void;
  promptConfirm: (options: PromptConfirmOptions) => Promise<boolean>;
  promptSelect: <T extends string>(options: PromptSelectOptions<T>) => Promise<T>;
  promptText: (options: PromptTextOptions) => Promise<string>;
}
