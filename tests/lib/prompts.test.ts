import { describe, expect, it } from 'bun:test';

import { createClackPrompter } from '../../src/lib/prompts';

describe('createClackPrompter', () => {
  it('exposes every prompting operation', () => {
    const prompter = createClackPrompter();

    expect(typeof prompter.confirm).toBe('function');
    expect(typeof prompter.select).toBe('function');
    expect(typeof prompter.text).toBe('function');
  });
});
