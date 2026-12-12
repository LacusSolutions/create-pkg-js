import { describe, expect, it } from 'bun:test';

import { readGitIdentity } from '../../src/scaffold/git-identity';
import { createFakeCommandRunner } from '../helpers/fakes';

describe('readGitIdentity', () => {
  describe('when both values are configured', () => {
    it('returns the name and email', async () => {
      const commands = createFakeCommandRunner({
        captureResults: ['Ada Lovelace\n', 'ada@example.com\n'],
      });

      const identity = await readGitIdentity(commands);

      expect(identity).toEqual({ email: 'ada@example.com', name: 'Ada Lovelace' });
      expect(commands.captures).toEqual([
        { args: ['config', '--global', '--get', 'user.name'], command: 'git', cwd: '' },
        { args: ['config', '--global', '--get', 'user.email'], command: 'git', cwd: '' },
      ]);
    });
  });

  describe('when a value is unset', () => {
    it('returns an empty string for the failing lookup', async () => {
      const commands = createFakeCommandRunner({
        captureResults: ['Ada Lovelace', new Error('exit code 1')],
      });

      const identity = await readGitIdentity(commands);

      expect(identity).toEqual({ email: '', name: 'Ada Lovelace' });
    });
  });

  describe('when nothing is configured', () => {
    it('returns empty strings', async () => {
      const identity = await readGitIdentity(createFakeCommandRunner());

      expect(identity).toEqual({ email: '', name: '' });
    });
  });
});
