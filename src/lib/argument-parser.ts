import { cac } from 'cac';

export interface ArgumentOption {
  description: string;
  long: string;
  short?: string;
  value?: boolean;
}

export interface ParsedArguments {
  args: readonly string[];
  options: Record<string, unknown>;
}

/**
 * Argument parsing the application needs from the CLI framework.
 */
export interface ArgumentParser {
  /**
   * Parses arguments against a set of option definitions.
   *
   * @param options Options the CLI accepts.
   * @param argv Arguments after the executable.
   * @returns The positional arguments and parsed options.
   */
  parse: (options: readonly ArgumentOption[], argv: readonly string[]) => ParsedArguments;
}

/**
 * Builds the argument parser used by the executable.
 *
 * @param name Executable name shown by the parser.
 * @returns A parser backed by cac.
 */
export function createArgumentParser(name: string): ArgumentParser {
  return {
    parse: (options, argv): ParsedArguments => {
      const cli = cac(name);

      cli.globalCommand.ignoreOptionDefaultValue();
      options.forEach((option) => {
        const flags = option.short ? `${option.short}, ${option.long}` : option.long;

        cli.option(option.value ? `${flags} <value>` : flags, option.description);
      });

      const parsed = cli.parse(['node', name, ...argv], { run: false });

      return { args: parsed.args, options: parsed.options as Record<string, unknown> };
    },
  };
}
