export interface CliOptions {
  help: boolean;
  name?: string;
}

export const HELP_TEXT = `Usage: create-js-pkg [options]

Options:
  -n, --name <name>  Greet a specific name instead of prompting
  -h, --help         Show this help message

Examples:
  npx create-js-pkg
  bunx create-js-pkg
  pnpm dlx create-js-pkg
  npx create-js-pkg --name Ada`;

/**
 * Parses the CLI arguments.
 *
 * @param argv Arguments after the executable, e.g. `process.argv.slice(2)`.
 * @returns The parsed options.
 * @throws {Error} When an option is unknown or `--name` has no value.
 */
export function parseArgs(argv: readonly string[]): CliOptions {
  const options: CliOptions = { help: false };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    if (argument === '--help' || argument === '-h') {
      options.help = true;
      continue;
    }

    if (argument === '--name' || argument === '-n') {
      const value = argv[index + 1];

      if (!value || value.startsWith('-')) {
        throw new Error(`Missing value for ${argument}`);
      }

      options.name = value;
      index += 1;
      continue;
    }

    if (argument.startsWith('--name=')) {
      const value = argument.slice('--name='.length);

      if (!value) {
        throw new Error('Missing value for --name');
      }

      options.name = value;
      continue;
    }

    throw new Error(`Unknown argument: ${argument}`);
  }

  return options;
}
