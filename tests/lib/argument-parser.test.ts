import { describe, expect, it } from 'bun:test';

import { createArgumentParser } from '../../src/lib/argument-parser';

const OPTIONS = [
  { description: 'Package name', long: '--name', short: '-n', value: true },
  { description: 'Accept defaults', long: '--yes', short: '-y' },
  { description: 'Skip installation', long: '--no-install' },
] as const;

describe('createArgumentParser', () => {
  describe('when value options use their long, short, and equals forms', () => {
    it('returns the parsed value', () => {
      const parser = createArgumentParser('create-js-pkg');

      expect(parser.parse(OPTIONS, ['--name', 'demo']).options.name).toBe('demo');
      expect(parser.parse(OPTIONS, ['-n', 'demo']).options.name).toBe('demo');
      expect(parser.parse(OPTIONS, ['--name=demo']).options.name).toBe('demo');
    });
  });

  describe('when a boolean option is present', () => {
    it('returns true for the positive form', () => {
      const parser = createArgumentParser('create-js-pkg');

      expect(parser.parse(OPTIONS, ['--yes']).options.yes).toBe(true);
    });
  });

  describe('when a negated option is present', () => {
    it('returns false for the negated form', () => {
      const parser = createArgumentParser('create-js-pkg');

      expect(parser.parse(OPTIONS, ['--no-install']).options.install).toBe(false);
    });
  });

  describe('when options are absent', () => {
    it('leaves them undefined instead of injecting defaults', () => {
      const parser = createArgumentParser('create-js-pkg');
      const { options } = parser.parse(OPTIONS, []);

      expect(options.name).toBeUndefined();
      expect(options.yes).toBeUndefined();
      expect(options.install).toBeUndefined();
    });
  });

  describe('when positional arguments are provided', () => {
    it('returns them in order', () => {
      const parser = createArgumentParser('create-js-pkg');

      expect(parser.parse(OPTIONS, ['demo']).args).toEqual(['demo']);
    });

    it('keeps the positional after dashed boolean flags', () => {
      const parser = createArgumentParser('create-js-pkg');
      const parsed = parser.parse(
        [
          { description: 'Node test', long: '--node-test' },
          { description: 'Skip Node test', long: '--no-node-test' },
          { description: 'Dry run', long: '--dry-run' },
        ],
        ['--node-test', '--dry-run', 'demo'],
      );

      expect(parsed.args).toEqual(['demo']);
      expect(parsed.options.nodeTest).toBe(true);
      expect(parsed.options.dryRun).toBe(true);
    });
  });

  describe('when arguments follow the separator', () => {
    it('returns the remaining arguments as positionals', () => {
      const parser = createArgumentParser('create-js-pkg');
      const parsed = parser.parse(OPTIONS, ['--', 'demo']);

      expect(parsed.args).toEqual([]);
      expect(parsed.options['--']).toEqual(['demo']);
    });
  });
});
