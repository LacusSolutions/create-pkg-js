import { describe, expect, it } from 'bun:test';

import { parseArgs } from '../src/args';

describe('parseArgs', () => {
  describe('when no argument is given', () => {
    it('returns the default options', () => {
      expect(parseArgs([])).toEqual({ help: false });
    });
  });

  describe('when help is requested', () => {
    it('accepts the long flag', () => {
      expect(parseArgs(['--help'])).toEqual({ help: true });
    });

    it('accepts the short flag', () => {
      expect(parseArgs(['-h'])).toEqual({ help: true });
    });
  });

  describe('when a name is given', () => {
    it('captures the value that follows --name', () => {
      expect(parseArgs(['--name', 'Ada'])).toEqual({ help: false, name: 'Ada' });
    });

    it('captures the value that follows -n', () => {
      expect(parseArgs(['-n', 'Grace'])).toEqual({ help: false, name: 'Grace' });
    });

    it('accepts the --name=value syntax', () => {
      expect(parseArgs(['--name=Katherine'])).toEqual({
        help: false,
        name: 'Katherine',
      });
    });
  });

  describe('when the name option has no value', () => {
    it('rejects a missing value', () => {
      expect(() => parseArgs(['--name'])).toThrow('Missing value for --name');
    });

    it('rejects another option as the value', () => {
      expect(() => parseArgs(['--name', '--help'])).toThrow('Missing value for --name');
    });

    it('rejects an empty inline value', () => {
      expect(() => parseArgs(['--name='])).toThrow('Missing value for --name');
    });
  });

  describe('when an unknown argument is given', () => {
    it('throws an error naming the argument', () => {
      expect(() => parseArgs(['--verbose'])).toThrow('Unknown argument: --verbose');
    });
  });
});
