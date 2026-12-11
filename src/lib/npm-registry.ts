const REGISTRY_URL = 'https://registry.npmjs.org';
const REQUEST_TIMEOUT_MS = 3000;

/**
 * Outcome of checking a package name against the npm registry.
 */
export type PackageAvailability = 'available' | 'taken' | 'unknown';

/**
 * Fetches a registry document.
 */
export type RegistryFetcher = (url: string, init?: RequestInit) => Promise<{ status: number }>;

/**
 * Package-name availability lookups the application needs.
 */
export interface PackageRegistry {
  /**
   * Checks whether a package name is already published.
   *
   * @param name Package name, optionally scoped as `@scope/name`.
   * @returns `available`, `taken`, or `unknown` when the registry could not be
   *   reached.
   */
  checkAvailability: (name: string) => Promise<PackageAvailability>;
}

/**
 * Builds the npm registry adapter used by the executable.
 *
 * @param fetcher HTTP client; defaults to the global fetch.
 * @returns A registry backed by the npm registry API.
 */
export function createNpmRegistry(fetcher: RegistryFetcher = fetch): PackageRegistry {
  return {
    checkAvailability: async (name): Promise<PackageAvailability> => {
      try {
        const response = await fetcher(`${REGISTRY_URL}/${encodeURIComponent(name)}`, {
          headers: { accept: 'application/json' },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (response.status === 200) {
          return 'taken';
        }

        if (response.status === 404) {
          return 'available';
        }

        return 'unknown';
      } catch {
        return 'unknown';
      }
    },
  };
}
