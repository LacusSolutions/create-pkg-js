import { describe, expect, it } from 'bun:test';
import { stripVTControlCharacters } from 'node:util';

import { HELP_TEXT } from '../src/args';
import { type CliIO, formatRuntime, run } from '../src/cli';

/**
 * Reads the last line printed by the CLI without ANSI escape codes, which
 * picocolors emits whenever color is supported (e.g. in CI).
 *
 * @param output Lines collected by the fake I/O.
 * @returns The plain last line.
 */
function lastLine(output: string[]): string {
  return stripVTControlCharacters(output.at(-1) ?? '');
}

function createIO(overrides: Partial<CliIO> = {}): {
  io: CliIO;
  output: string[];
} {
  const output: string[] = [];
  const io: CliIO = {
    isInteractive: false,
    print: (message) => {
      output.push(message);
    },
    promptName: () => Promise.resolve('World'),
    ...overrides,
  };

  return { io, output };
}

describe('formatRuntime', () => {
  describe('when running on Bun', () => {
    it('labels the Bun runtime', () => {
      expect(formatRuntime({ name: 'bun', version: '1.4.5' })).toBe('Bun 1.4.5');
    });
  });

  describe('when running on Node.js', () => {
    it('labels the Node.js runtime', () => {
      expect(formatRuntime({ name: 'node', version: '24.13.1' })).toBe('Node.js 24.13.1');
    });
  });
});

describe('run', () => {
  describe('when help is requested', () => {
    it('prints the usage without prompting', async () => {
      const { io, output } = createIO({
        isInteractive: true,
        promptName: () => Promise.reject(new Error('must not prompt')),
      });

      await run(['--help'], io);

      expect(output).toEqual([HELP_TEXT]);
    });
  });

  describe('when a name is given as an argument', () => {
    it('greets the provided name', async () => {
      const { io, output } = createIO();

      await run(['--name', 'Ada'], io);

      expect(lastLine(output)).toContain('Hello, Ada!');
    });
  });

  describe('when the terminal is not interactive', () => {
    it('falls back to the default name', async () => {
      const { io, output } = createIO();

      await run([], io);

      expect(lastLine(output)).toContain('Hello, World!');
    });
  });

  describe('when the terminal is interactive', () => {
    it('prompts for a name and greets it', async () => {
      let prompted = false;
      const { io, output } = createIO({
        isInteractive: true,
        promptName: () => {
          prompted = true;

          return Promise.resolve('Grace');
        },
      });

      await run([], io);

      expect(prompted).toBe(true);
      expect(lastLine(output)).toContain('Hello, Grace!');
    });
  });
});
