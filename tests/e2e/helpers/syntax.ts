import { extname } from 'node:path';
import ts from 'typescript';

const SCRIPT_KINDS: Readonly<Record<string, ts.ScriptKind>> = {
  '.cjs': ts.ScriptKind.JS,
  '.js': ts.ScriptKind.JS,
  '.jsx': ts.ScriptKind.JSX,
  '.mjs': ts.ScriptKind.JS,
  '.ts': ts.ScriptKind.TS,
  '.tsx': ts.ScriptKind.TSX,
};

const JSON_WITHOUT_EXTENSION = new Set(['.commitlintrc', '.releaserc']);
const diagnosticsCache = new Map<string, Map<string, string[]>>();
const jsonCache = new Map<string, string>();

interface SourceFileWithDiagnostics extends ts.SourceFile {
  parseDiagnostics?: readonly ts.Diagnostic[];
}

function scriptDiagnostics(path: string, contents: string, scriptKind: ts.ScriptKind): string[] {
  const sourceFile = ts.createSourceFile(
    path,
    contents,
    ts.ScriptTarget.Latest,
    true,
    scriptKind,
  ) as SourceFileWithDiagnostics;
  const diagnostics = sourceFile.parseDiagnostics;

  if (diagnostics === undefined) {
    const result = ts.transpileModule(contents, {
      compilerOptions: {
        allowJs: true,
        jsx: ts.JsxEmit.Preserve,
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ESNext,
      },
      fileName: path,
      reportDiagnostics: true,
    });

    return (result.diagnostics ?? [])
      .filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error)
      .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, ' '));
  }

  return diagnostics
    .filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error)
    .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, ' '));
}

function jsonError(contents: string): string {
  try {
    JSON.parse(contents);

    return '';
  } catch (error) {
    return (error as Error).message;
  }
}

/**
 * Validates the syntax of every generated script and JSON artifact.
 *
 * Diagnostics are cached by extension and contents because the full combination
 * matrix regenerates the same templates many times.
 *
 * @param files Generated files keyed by project-relative path.
 * @throws {Error} When any generated file has a syntax error.
 */
export function assertGeneratedFileSyntax(files: ReadonlyMap<string, string>): void {
  const failures: string[] = [];

  files.forEach((contents, path) => {
    const extension = extname(path);
    const scriptKind = SCRIPT_KINDS[extension];

    if (scriptKind !== undefined) {
      let extensionCache = diagnosticsCache.get(extension);

      if (extensionCache === undefined) {
        extensionCache = new Map();
        diagnosticsCache.set(extension, extensionCache);
      }

      let diagnostics = extensionCache.get(contents);

      if (diagnostics === undefined) {
        diagnostics = scriptDiagnostics(path, contents, scriptKind);
        extensionCache.set(contents, diagnostics);
      }

      if (diagnostics.length > 0) {
        failures.push(`${path}: ${diagnostics.join('; ')}`);
      }

      return;
    }

    if (extension === '.json' || JSON_WITHOUT_EXTENSION.has(path)) {
      let error = jsonCache.get(contents);

      if (error === undefined) {
        error = jsonError(contents);
        jsonCache.set(contents, error);
      }

      if (error !== '') {
        failures.push(`${path}: invalid JSON (${error})`);
      }
    }
  });

  if (failures.length > 0) {
    throw new Error(`Generated files have syntax errors:\n${failures.join('\n')}`);
  }
}
