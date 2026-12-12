import { describe, expect, it } from 'bun:test';

import { parseArgs } from '../src/args';

describe('parseArgs', () => {
  describe('when no argument is given', () => {
    it('returns the defaults', () => {
      expect(parseArgs([])).toEqual({ dryRun: false, help: false, yes: false });
    });
  });

  describe('when help is requested', () => {
    it('accepts the long flag', () => {
      expect(parseArgs(['--help'])).toEqual({ dryRun: false, help: true, yes: false });
    });

    it('accepts the short flag', () => {
      expect(parseArgs(['-h'])).toEqual({ dryRun: false, help: true, yes: false });
    });
  });

  describe('when a target directory is given', () => {
    it('captures the positional argument', () => {
      expect(parseArgs(['my-package'])).toEqual({
        directory: 'my-package',
        dryRun: false,
        help: false,
        yes: false,
      });
    });
  });

  describe('when value options are given', () => {
    it('captures the package name', () => {
      expect(parseArgs(['--name', 'Ada'])).toEqual({
        dryRun: false,
        help: false,
        name: 'Ada',
        yes: false,
      });
    });

    it('captures the short package name', () => {
      expect(parseArgs(['-n', 'Ada'])).toEqual({
        dryRun: false,
        help: false,
        name: 'Ada',
        yes: false,
      });
    });

    it('accepts the inline equals syntax for long options', () => {
      expect(parseArgs(['--name=Katherine'])).toEqual({
        dryRun: false,
        help: false,
        name: 'Katherine',
        yes: false,
      });
    });

    it('accepts the inline equals syntax for short options', () => {
      expect(parseArgs(['-n=Grace'])).toEqual({
        dryRun: false,
        help: false,
        name: 'Grace',
        yes: false,
      });
    });

    it('captures the description, author, and package manager', () => {
      expect(
        parseArgs([
          '--description',
          'A demo package.',
          '--author',
          'Ada Lovelace',
          '--package-manager',
          'pnpm',
        ]),
      ).toEqual({
        author: 'Ada Lovelace',
        description: 'A demo package.',
        dryRun: false,
        help: false,
        packageManager: 'pnpm',
        yes: false,
      });
    });

    it('captures the keywords', () => {
      expect(parseArgs(['--keywords', 'cli, scaffold'])).toEqual({
        dryRun: false,
        help: false,
        keywords: 'cli, scaffold',
        yes: false,
      });
    });

    it('captures the short keywords option', () => {
      expect(parseArgs(['-k=cli,scaffold'])).toEqual({
        dryRun: false,
        help: false,
        keywords: 'cli,scaffold',
        yes: false,
      });
    });

    it('captures a scoped package name and a directory together', () => {
      expect(parseArgs(['packages/demo', '--name', '@scope/demo'])).toEqual({
        directory: 'packages/demo',
        dryRun: false,
        help: false,
        name: '@scope/demo',
        yes: false,
      });
    });
  });

  describe('when boolean flags are given', () => {
    it('enables yes and dry-run and disables install and git', () => {
      expect(parseArgs(['--yes', '--dry-run', '--no-install', '--no-git'])).toEqual({
        dryRun: true,
        git: false,
        help: false,
        install: false,
        yes: true,
      });
    });

    it('accepts the short yes flag', () => {
      expect(parseArgs(['-y'])).toEqual({ dryRun: false, help: false, yes: true });
    });
  });

  describe('when a value option has no value', () => {
    it.each([
      ['--name'],
      ['-n'],
      ['--description'],
      ['--keywords'],
      ['-k'],
      ['--author'],
      ['--package-manager'],
    ] as const)('rejects %s without a value', (option) => {
      expect(() => parseArgs([option])).toThrow(`Missing value for ${option}`);
    });

    it('rejects another option as the value', () => {
      expect(() => parseArgs(['--name', '--help'])).toThrow('Missing value for --name');
    });

    it('rejects an empty inline value', () => {
      expect(() => parseArgs(['--name='])).toThrow('Missing value for --name');
    });
  });

  describe('when the package manager is unsupported', () => {
    it('names the supported managers', () => {
      expect(() => parseArgs(['--package-manager', 'deno'])).toThrow(
        'Unsupported package manager: deno. Use bun, npm, pnpm, or yarn.',
      );
    });
  });

  describe('when more than one target directory is given', () => {
    it('rejects the second positional argument', () => {
      expect(() => parseArgs(['one', 'two'])).toThrow('Only one target directory is allowed');
    });
  });

  describe('when an unknown argument is given', () => {
    it('throws an error naming the argument', () => {
      expect(() => parseArgs(['--verbose'])).toThrow('Unknown argument: --verbose');
    });

    it('rejects an unknown positional-looking flag', () => {
      expect(() => parseArgs(['-x'])).toThrow('Unknown argument: -x');
    });
  });
});
