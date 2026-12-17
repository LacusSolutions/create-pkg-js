import { type CliIO, type PromptMultiSelectOptions, type PromptSelectOptions } from '../../src/io';
import { type Colors } from '../../src/lib/colors';
import { type CommandRunner } from '../../src/lib/commands';
import { type FileSystem } from '../../src/lib/filesystem';
import { type PackageAvailability, type PackageRegistry } from '../../src/lib/npm-registry';

/**
 * Builds a color palette whose emphasis is visible in plain strings.
 *
 * @returns Identity colors, with cyan wrapping its text in asterisks.
 */
export function createFakeColors(): Colors {
  return {
    blue: (text): string => text,
    bold: (text): string => text,
    cyan: (text): string => `*${text}*`,
    dim: (text): string => text,
    green: (text): string => text,
  };
}

export interface FakeIO extends CliIO {
  multiSelectOptions: Array<PromptMultiSelectOptions<string>>;
  output: string[];
  promptMessages: string[];
  selectOptions: Array<PromptSelectOptions<string>>;
  warnings: string[];
}

export interface FakeIOOptions {
  confirmAnswers?: boolean[];
  isInteractive?: boolean;
  multiSelectAnswers?: string[][];
  selectAnswers?: string[];
  textAnswers?: string[];
}

/**
 * Builds a terminal fake with queued answers.
 *
 * @param options Interactive flag and answer queues.
 * @returns The fake I/O and the recorded output/prompts.
 */
export function createFakeIO({
  confirmAnswers = [],
  isInteractive = false,
  multiSelectAnswers = [],
  selectAnswers = [],
  textAnswers = [],
}: FakeIOOptions = {}): FakeIO {
  const multiSelectOptions: Array<PromptMultiSelectOptions<string>> = [];
  const output: string[] = [];
  const promptMessages: string[] = [];
  const selectOptions: Array<PromptSelectOptions<string>> = [];
  const warnings: string[] = [];

  return {
    isInteractive,
    multiSelectOptions,
    output,
    promptMessages,
    selectOptions,
    warnings,
    print: (message): void => {
      output.push(message);
    },
    promptConfirm: (options): Promise<boolean> => {
      promptMessages.push(options.message);

      return Promise.resolve(confirmAnswers.shift() ?? options.default ?? true);
    },
    promptMultiSelect: <T extends string>(options: PromptMultiSelectOptions<T>): Promise<T[]> => {
      promptMessages.push(options.message);
      multiSelectOptions.push(options);

      const answer = multiSelectAnswers.shift();

      if (answer !== undefined) {
        return Promise.resolve(answer as T[]);
      }

      return Promise.resolve([...(options.default ?? [])] as T[]);
    },
    promptSelect: <T extends string>(options: PromptSelectOptions<T>): Promise<T> => {
      promptMessages.push(options.message);
      selectOptions.push(options);

      const answer = selectAnswers.shift();

      if (answer !== undefined) {
        return Promise.resolve(answer as T);
      }

      if (options.default !== undefined) {
        return Promise.resolve(options.default);
      }

      return Promise.resolve(options.choices[0].value);
    },
    promptText: (options): Promise<string> => {
      promptMessages.push(options.message);

      return Promise.resolve(textAnswers.shift() ?? options.default ?? '');
    },
    warn: (message): void => {
      output.push(message);
      warnings.push(message);
    },
  };
}

export interface FakePackageRegistry extends PackageRegistry {
  checkedNames: string[];
}

/**
 * Builds a package registry whose answer is queued or computed.
 *
 * @param result Fixed availability, or a function of the checked name.
 * @returns The fake registry and the names it checked.
 */
export function createFakePackageRegistry(
  result: ((name: string) => PackageAvailability) | PackageAvailability = 'available',
): FakePackageRegistry {
  const checkedNames: string[] = [];

  return {
    checkedNames,
    checkAvailability: (name): Promise<PackageAvailability> => {
      checkedNames.push(name);

      return Promise.resolve(typeof result === 'function' ? result(name) : result);
    },
  };
}

export interface FakeFileSystem extends FileSystem {
  directories: Set<string>;
  files: Map<string, string>;
  operations: string[];
}

export interface FakeFileSystemSeed {
  directories?: string[];
  files?: Record<string, string>;
}

/**
 * Builds an in-memory filesystem adapter that records operations.
 *
 * @param seed Initial directories and files.
 * @returns The fake filesystem.
 */
export function createFakeFileSystem({
  directories = [],
  files = {},
}: FakeFileSystemSeed = {}): FakeFileSystem {
  const fakeDirectories = new Set(directories);
  const fakeFiles = new Map(Object.entries(files));
  const operations: string[] = [];

  return {
    directories: fakeDirectories,
    files: fakeFiles,
    operations,
    exists: (path): Promise<boolean> => {
      operations.push(`exists:${path}`);

      return Promise.resolve(fakeDirectories.has(path) || fakeFiles.has(path));
    },
    isDirectory: (path): Promise<boolean> => {
      operations.push(`isDirectory:${path}`);

      return Promise.resolve(fakeDirectories.has(path));
    },
    mkdir: (path): Promise<void> => {
      operations.push(`mkdir:${path}`);
      fakeDirectories.add(path);

      return Promise.resolve();
    },
    readDirectory: (path): Promise<string[]> => {
      operations.push(`readDirectory:${path}`);

      const prefix = path.endsWith('/') ? path : `${path}/`;
      const entries = new Set<string>();

      [...fakeFiles.keys(), ...fakeDirectories].forEach((entry) => {
        if (entry.startsWith(prefix)) {
          const [child] = entry.slice(prefix.length).split('/');

          if (child) {
            entries.add(child);
          }
        }
      });

      return Promise.resolve([...entries].sort());
    },
    readFile: (path): Promise<string> => {
      operations.push(`readFile:${path}`);

      const contents = fakeFiles.get(path);

      if (contents === undefined) {
        return Promise.reject(new Error(`ENOENT: ${path}`));
      }

      return Promise.resolve(contents);
    },
    writeFile: (path, contents): Promise<void> => {
      operations.push(`writeFile:${path}`);
      fakeFiles.set(path, contents);

      return Promise.resolve();
    },
  };
}

export interface FakeCommandCall {
  args: string[];
  command: string;
  cwd: string;
}

export interface FakeCommandRunner extends CommandRunner {
  calls: FakeCommandCall[];
  captures: FakeCommandCall[];
}

export interface FakeCommandRunnerOptions {
  captureResults?: Array<Error | string>;
}

/**
 * Builds a command runner that records calls instead of spawning.
 *
 * @param options Queued results for captured commands; errors reject.
 * @returns The fake command runner.
 */
export function createFakeCommandRunner({
  captureResults = [],
}: FakeCommandRunnerOptions = {}): FakeCommandRunner {
  const calls: FakeCommandCall[] = [];
  const captures: FakeCommandCall[] = [];

  return {
    calls,
    captures,
    capture: (command, args, options): Promise<string> => {
      captures.push({ args: [...args], command, cwd: options?.cwd ?? '' });

      const result = captureResults.shift() ?? '';

      return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
    },
    run: (command, args, options): Promise<void> => {
      calls.push({ args: [...args], command, cwd: options?.cwd ?? '' });

      return Promise.resolve();
    },
  };
}
