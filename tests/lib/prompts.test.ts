import { type TextOptions } from '@clack/prompts';
import { describe, expect, it } from 'bun:test';

import { createClackPrompter } from '../../src/lib/prompts';

describe('createClackPrompter', () => {
  it('exposes every prompting operation', () => {
    const prompter = createClackPrompter();

    expect(typeof prompter.confirm).toBe('function');
    expect(typeof prompter.select).toBe('function');
    expect(typeof prompter.text).toBe('function');
  });

  describe('when a text prompt has a default', () => {
    it('prefills the input so the default can be edited or erased', async () => {
      let received: TextOptions | undefined;
      const prompter = createClackPrompter({
        text: async (options): Promise<string> => {
          received = options;

          return 'Ada Lovelace';
        },
      });

      await expect(prompter.text({ default: 'Ada Lovelace', message: 'Author?' })).resolves.toBe(
        'Ada Lovelace',
      );

      expect(received?.initialValue).toBe('Ada Lovelace');
      expect(received?.defaultValue).toBeUndefined();
    });
  });
});
