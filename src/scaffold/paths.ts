/**
 * Checks that a template path stays inside its template or target directory.
 *
 * @param path Relative path from a template manifest.
 * @returns Whether the path is relative and free of parent traversal.
 */
export function isSafeRelativePath(path: string): boolean {
  const normalized = path.replaceAll('\\', '/');

  return (
    normalized.length > 0
    && normalized !== '.'
    && !normalized.startsWith('/')
    && !normalized.split('/').includes('..')
    && !/^[a-z]:/i.test(normalized)
  );
}
