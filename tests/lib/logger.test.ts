import { describe, expect, it } from 'bun:test';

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
      const output = capture(process.stdout, () => {
        logger.log('scaffold started');
      });

      expect(output).toContain('scaffold started');
    });

    it('does not reformat markdown-like characters', () => {
      const logger = createConsolaLogger();
      const output = capture(process.stdout, () => {
        logger.log('  ___ _ __ _');
      });

      expect(output).toContain('  ___ _ __ _');
      expect(output).not.toContain('\u001B[4m');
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
