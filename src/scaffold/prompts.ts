import { type CliOptions } from '../args';
import { type RuntimeInfo } from '../environment';
import { type CliIO } from '../io';
import { type PackageRegistry } from '../lib/npm-registry';
import { type PackageManagerAgent } from '../lib/package-manager-detection';
import {
  resolvePackageManager,
  resolveTestCommand,
  SUPPORTED_PACKAGE_MANAGERS,
  type SupportedPackageManager,
} from '../package-manager';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_LICENSE,
  DEFAULT_TEMPLATE,
  type PackageConfig,
  resolveTargetDirectory,
  suggestedPackageName,
  validatePackageName,
} from './config';

export interface CollectPackageConfigOptions {
  cwd: string;
  detectedAgent: null | PackageManagerAgent;
  io: CliIO;
  now?: () => Date;
  options: CliOptions;
  registry: PackageRegistry;
  runtime: RuntimeInfo;
}

const PACKAGE_MANAGER_CHOICES = SUPPORTED_PACKAGE_MANAGERS.map((manager) => ({
  name: manager,
  value: manager,
}));

type NameDecision = 'private' | 'rename';

interface ResolvedName {
  name: string;
  private: boolean;
}

/**
 * Explains why a taken name is a constraint and what the alternatives are.
 *
 * @param name Package name that is already published.
 * @returns The warning shown before the decision prompt.
 */
function takenNameWarning(name: string): string {
  const scopedExample = name.startsWith('@') ? '@your-scope/package-name' : `@your-scope/${name}`;

  return [
    `Warning: the package name "${name}" is already taken on npm.`,
    'Using it is not forbidden; it only prevents publishing the package to npm.',
    `Scoped names such as "${scopedExample}" avoid the collision.`,
    'If you keep the name, mark the project as private.',
  ].join('\n');
}

/**
 * Resolves a package name, asking again when the chosen name is taken.
 *
 * @param initialName Name from a flag, if any.
 * @param suggestedName Name derived from the target directory.
 * @param options Parsed flags, including `--yes`.
 * @param io Terminal I/O used for warnings and prompts.
 * @param registry Registry queried for name availability.
 * @returns The accepted name and whether the project should be private.
 * @throws {Error} When a name is missing or invalid.
 */
async function resolveAvailablePackageName(
  initialName: string | undefined,
  suggestedName: string,
  options: CliOptions,
  io: CliIO,
  registry: PackageRegistry,
): Promise<ResolvedName> {
  let candidate = initialName;
  let useSuggestion = initialName === undefined;

  for (;;) {
    if (!candidate) {
      if (options.yes) {
        candidate = suggestedName;
      } else {
        candidate = await io.promptText({
          default: useSuggestion && suggestedName ? suggestedName : undefined,
          message: 'Package name',
          validate: (value) => validatePackageName(value) ?? true,
        });
        useSuggestion = false;
      }
    }

    const nameError = validatePackageName(candidate);

    if (nameError) {
      throw new Error(nameError);
    }

    const availability = await registry.checkAvailability(candidate);

    if (availability !== 'taken') {
      return { name: candidate, private: false };
    }

    io.print(takenNameWarning(candidate));

    if (options.yes) {
      io.print(`Keeping "${candidate}" and marking the project as private.`);

      return { name: candidate, private: true };
    }

    const decision = await io.promptSelect<NameDecision>({
      choices: [
        { name: `Mark the project as private and keep "${candidate}"`, value: 'private' },
        { name: 'Try another name', value: 'rename' },
      ],
      default: 'private',
      message: 'How do you want to proceed?',
    });

    if (decision === 'private') {
      return { name: candidate, private: true };
    }

    candidate = undefined;
  }
}

/**
 * Collects the package configuration from flags and interactive prompts.
 *
 * @param options Parsed flags, terminal I/O, runtime, and environment inputs.
 * @returns The resolved package configuration.
 * @throws {Error} When a required value is missing or a non-interactive run
 *   cannot prompt.
 */
export async function collectPackageConfig({
  cwd,
  detectedAgent,
  io,
  now = (): Date => new Date(),
  options,
  registry,
  runtime,
}: CollectPackageConfigOptions): Promise<PackageConfig> {
  if (!io.isInteractive && !options.yes) {
    throw new Error('Cannot prompt in a non-interactive terminal. Pass --yes to use defaults.');
  }

  const fallbackPackageManager = resolvePackageManager({
    detectedAgent,
    requested: options.packageManager,
    runtime,
  });

  const targetDirectory = resolveTargetDirectory(cwd, options.directory);
  const { name: packageName, private: isPrivate } = await resolveAvailablePackageName(
    options.name,
    suggestedPackageName(targetDirectory),
    options,
    io,
    registry,
  );

  const description =
    options.description
    ?? (options.yes
      ? DEFAULT_DESCRIPTION
      : await io.promptText({
          default: DEFAULT_DESCRIPTION,
          message: 'Package description',
        }));
  const author =
    options.author
    ?? (options.yes
      ? ''
      : await io.promptText({
          default: '',
          message: 'Author (optional)',
        }));
  const packageManager =
    options.packageManager
    ?? (options.yes
      ? fallbackPackageManager
      : await io.promptSelect<SupportedPackageManager>({
          choices: PACKAGE_MANAGER_CHOICES,
          default: fallbackPackageManager,
          message: 'Package manager',
        }));
  const install =
    options.install
    ?? (options.yes
      ? true
      : await io.promptConfirm({
          default: true,
          message: 'Install dependencies?',
        }));
  const git =
    options.git
    ?? (options.yes
      ? true
      : await io.promptConfirm({
          default: true,
          message: 'Initialize a Git repository?',
        }));

  return {
    author,
    description,
    git,
    install,
    license: DEFAULT_LICENSE,
    packageManager,
    packageName,
    private: isPrivate,
    targetDirectory,
    template: DEFAULT_TEMPLATE,
    testCommand: resolveTestCommand(runtime),
    year: String(now().getFullYear()),
  };
}
