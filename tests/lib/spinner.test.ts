import { describe, expect, it } from 'bun:test';

import { createOraSpinnerFactory } from '../../src/lib/spinner';

describe('createOraSpinnerFactory', () => {
  describe('when the spinner is silent', () => {
    it('can start, succeed, fail, and stop without writing', () => {
      const spinner = createOraSpinnerFactory().create({ isSilent: true, text: 'Working' });

      expect(() => {
        spinner.start();
        spinner.succeed('Done');
        spinner.start('Again');
        spinner.fail('Boom');
        spinner.start();
        spinner.stop();
      }).not.toThrow();
    });
  });

  describe('when text is provided at creation time', () => {
    it('creates an independent spinner per call', () => {
      const factory = createOraSpinnerFactory();
      const first = factory.create({ isSilent: true, text: 'First' });
      const second = factory.create({ isSilent: true, text: 'Second' });

      expect(first).not.toBe(second);
    });
  });
});
