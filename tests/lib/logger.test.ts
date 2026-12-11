import { describe, expect, it } from 'bun:test';
import { consola } from 'consola';

import { createConsolaLogger } from '../../src/lib/logger';

/**
 * Captures what a synchronous action writes to a stream.
 *
 * @param stream Stream to capture.
 * @param action Action that writes to the stream.
 * @returns The captured output.
 */
function capture(stream: NodeJS.WriteStream, action: () => void): string {
  const chunks: string[] = [];
  const original = stream.write;

  stream.write = ((chunk: unknown): boolean => {
    chunks.push(String(chunk));

    return true;
  }) as typeof stream.write;

  try {
    action();
  } finally {
    stream.write = original;
  }

  return chunks.join('');
}

describe('createConsolaLogger', () => {
  describe('when logging a plain message', () => {
    it('writes it to the output stream', () => {
      const logger = createConsolaLogger();
      const originalLevel = consola.level;

      // Consola lowers its level under NODE_ENV=test, hiding plain logs.
      consola.level = 3;

      try {
        const output = capture(process.stdout, () => {
          logger.log('scaffold started');
        });

        expect(output).toContain('scaffold started');
      } finally {
        consola.level = originalLevel;
      }
    });
  });

  describe('when reporting an error', () => {
    it('writes it to the error stream', () => {
      const logger = createConsolaLogger();

      const output = capture(process.stderr, () => {
        logger.error('create-js-pkg: boom');
      });

      expect(output).toContain('create-js-pkg: boom');
    });
  });
});
