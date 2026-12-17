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
 * Converts a dashed long option into the camelCase spelling cac expects for
 * boolean tracking.
 *
 * @param long Long option spelling, e.g. `--dry-run`.
 * @returns Camel-cased flags, e.g. `--dryRun`.
 */
function camelCaseLongFlag(long: string): string {
  const body = long.slice(2).replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

  return `--${body}`;
}

/**
 * Rewrites dashed boolean options to cac's camelCase form for parsing.
 *
 * Cac registers boolean option names in camelCase, but its underlying parser
 * compares them against the raw dashed argument. Without this normalization, a
 * dashed boolean option followed by a positional argument consumes it as a
 * value. Negated `--no-*` options already work and are left untouched.
 *
 * @param argv Raw arguments after the executable.
 * @param options Registered parser options.
 * @returns Arguments safe to pass to cac.
 */
function normalizeBooleanFlags(
  argv: readonly string[],
  options: readonly ArgumentOption[],
): string[] {
  const replacements = new Map<string, string>();

  options.forEach((option) => {
    if (
      option.value === true
      || !option.long.startsWith('--')
      || option.long.startsWith('--no-')
      || !option.long.includes('-', 2)
    ) {
      return;
    }

    replacements.set(option.long, camelCaseLongFlag(option.long));
  });

  if (replacements.size === 0) {
    return [...argv];
  }

  const normalized: string[] = [];
  let afterSeparator = false;

  argv.forEach((argument) => {
    if (afterSeparator) {
      normalized.push(argument);

      return;
    }

    if (argument === '--') {
      afterSeparator = true;
      normalized.push(argument);

      return;
    }

    const equalsIndex = argument.indexOf('=');
    const name = equalsIndex >= 0 ? argument.slice(0, equalsIndex) : argument;
    const replacement = replacements.get(name);

    if (replacement === undefined) {
      normalized.push(argument);
    } else {
      normalized.push(
        equalsIndex >= 0 ? `${replacement}${argument.slice(equalsIndex)}` : replacement,
      );
    }
  });

  return normalized;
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

      const parsed = cli.parse(['node', name, ...normalizeBooleanFlags(argv, options)], {
        run: false,
      });

      return { args: parsed.args, options: parsed.options as Record<string, unknown> };
    },
  };
}
