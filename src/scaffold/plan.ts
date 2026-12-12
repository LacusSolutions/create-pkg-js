import { type PackageConfig } from './config';
import { isSafeRelativePath } from './paths';
import { renderTemplate } from './render';
import { type LoadedTemplate } from './template';

export interface PlannedCommand {
  args: string[];
  command: string;
  label: string;
}

export interface PlannedFile {
  contents: string;
  path: string;
}

export interface ScaffoldPlan {
  commands: PlannedCommand[];
  files: PlannedFile[];
  targetDirectory: string;
}

/**
 * Builds the files and commands needed to scaffold a project.
 *
 * This function is pure: template contents are already loaded and no filesystem
 * or process access happens here.
 *
 * @param config Resolved package configuration.
 * @param template Loaded template.
 * @returns The complete scaffold plan.
 */
export function buildScaffoldPlan(config: PackageConfig, template: LoadedTemplate): ScaffoldPlan {
  const values: Record<string, string> = {
    author: config.author,
    copyrightHolder: config.author || config.packageName,
    description: config.description,
    keywordsProperty:
      config.keywords.length > 0 ? `  "keywords": ${JSON.stringify(config.keywords)},\n` : '',
    license: config.license,
    packageManager: config.packageManager,
    packageName: config.packageName,
    privateProperty: config.private ? '  "private": true,\n' : '',
    testCommand: config.testCommand,
    year: config.year,
  };

  const files = template.files.map((file) => {
    if (!isSafeRelativePath(file.target)) {
      throw new Error(`Unsafe template target: ${file.target}`);
    }

    return {
      contents: file.render ? renderTemplate(file.contents, values) : file.contents,
      path: file.target,
    };
  });

  const commands: PlannedCommand[] = [];

  if (config.git) {
    commands.push({ args: ['init'], command: 'git', label: 'git init' });
  }

  if (config.install) {
    commands.push({
      args: ['install'],
      command: config.packageManager,
      label: `${config.packageManager} install`,
    });
  }

  return { commands, files, targetDirectory: config.targetDirectory };
}

/**
 * Formats a plan for dry-run output.
 *
 * @param plan Scaffold plan.
 * @returns Human-readable plan.
 */
export function formatScaffoldPlan(plan: ScaffoldPlan): string {
  const lines = ['Dry run — no files written.', `Target: ${plan.targetDirectory}`, '', 'Files:'];

  plan.files.forEach((file) => {
    lines.push(`  ${file.path}`);
  });

  lines.push('', 'Commands:');

  if (plan.commands.length === 0) {
    lines.push('  none');
  } else {
    plan.commands.forEach((command) => {
      lines.push(`  ${command.label}`);
    });
  }

  return lines.join('\n');
}
