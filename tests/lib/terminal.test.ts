import { describe, expect, it } from 'bun:test';

import { createTerminal } from '../../src/lib/terminal';

describe('createTerminal', () => {
  describe('when the stream reports its width', () => {
    it('returns the column count', () => {
      expect(createTerminal({ columns: 120 }).columns()).toBe(120);
    });

    it('reflects a later resize', () => {
      const stream: { columns?: number } = { columns: 80 };
      const terminal = createTerminal(stream);

      stream.columns = 120;

      expect(terminal.columns()).toBe(120);
    });
  });

  describe('when the stream does not report its width', () => {
    it('returns undefined', () => {
      expect(createTerminal({}).columns()).toBeUndefined();
    });
  });
});
