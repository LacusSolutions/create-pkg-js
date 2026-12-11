import { describe, expect, it } from 'bun:test';

import { createNpmRegistry, type RegistryFetcher } from '../../src/lib/npm-registry';

interface RecordedRequest {
  init: RequestInit | undefined;
  url: string;
}

/**
 * Builds a fetcher that records requests and always answers with a status.
 *
 * @param status HTTP status to return.
 * @returns The fetcher and the requests it recorded.
 */
function createFetcher(status: number): { fetcher: RegistryFetcher; requests: RecordedRequest[] } {
  const requests: RecordedRequest[] = [];

  return {
    fetcher: (url, init): Promise<{ status: number }> => {
      requests.push({ init, url });

      return Promise.resolve({ status });
    },
    requests,
  };
}

describe('createNpmRegistry', () => {
  describe('when the registry returns 200', () => {
    it('reports the name as taken', async () => {
      const { fetcher } = createFetcher(200);

      expect(await createNpmRegistry(fetcher).checkAvailability('react')).toBe('taken');
    });
  });

  describe('when the registry returns 404', () => {
    it('reports the name as available', async () => {
      const { fetcher } = createFetcher(404);

      expect(await createNpmRegistry(fetcher).checkAvailability('fresh-name')).toBe('available');
    });
  });

  describe('when the registry returns another status', () => {
    it('reports the result as unknown', async () => {
      const { fetcher } = createFetcher(500);

      expect(await createNpmRegistry(fetcher).checkAvailability('demo')).toBe('unknown');
    });
  });

  describe('when the request fails', () => {
    it('reports the result as unknown', async () => {
      const fetcher: RegistryFetcher = () => Promise.reject(new Error('offline'));

      expect(await createNpmRegistry(fetcher).checkAvailability('demo')).toBe('unknown');
    });
  });

  describe('when the name is scoped', () => {
    it('percent-encodes the scope separator', async () => {
      const { fetcher, requests } = createFetcher(404);

      await createNpmRegistry(fetcher).checkAvailability('@scope/pkg');

      expect(requests[0]?.url).toBe('https://registry.npmjs.org/%40scope%2Fpkg');
    });
  });

  describe('when a request is made', () => {
    it('accepts JSON and sets a timeout signal', async () => {
      const { fetcher, requests } = createFetcher(404);

      await createNpmRegistry(fetcher).checkAvailability('demo');

      expect(requests[0]?.init?.headers).toEqual({ accept: 'application/json' });
      expect(requests[0]?.init?.signal).toBeInstanceOf(AbortSignal);
    });
  });
});
