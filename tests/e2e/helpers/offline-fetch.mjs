const REGISTRY_URL = 'https://registry.npmjs.org/';
const TAKEN_NAMES = new Set(['taken-name']);

/**
 * Replaces network access with deterministic npm registry answers for E2E
 * process tests.
 *
 * @param {RequestInfo | URL} input Fetch input.
 * @returns {Promise<{ status: number }>} Simulated registry response.
 */
globalThis.fetch = async (input) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

  if (!url.startsWith(REGISTRY_URL)) {
    throw new Error(`Unexpected network request in E2E test: ${url}`);
  }

  const name = decodeURIComponent(url.slice(REGISTRY_URL.length));

  return { status: TAKEN_NAMES.has(name) ? 200 : 404 };
};
