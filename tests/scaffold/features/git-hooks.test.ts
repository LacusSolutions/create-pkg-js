import { describe, expect, it } from 'bun:test';

import { mergeGitHooks } from '../../../src/scaffold/features/git-hooks';

describe('mergeGitHooks', () => {
  it('keeps placeholders when no real contribution exists', () => {
    const hooks = mergeGitHooks([
      {
        featureId: 'husky',
        hook: 'pre-commit',
        lines: ['echo "skip"'],
        placeholder: true,
      },
    ]);

    expect(hooks.get('pre-commit')).toBe('echo "skip"\n');
  });

  it('drops the placeholder when a real contribution exists', () => {
    const hooks = mergeGitHooks([
      {
        featureId: 'husky',
        hook: 'pre-commit',
        lines: ['echo "skip"'],
        placeholder: true,
      },
      {
        featureId: 'lint-staged',
        hook: 'pre-commit',
        lines: ['bun x lint-staged'],
      },
    ]);

    expect(hooks.get('pre-commit')).toBe('bun x lint-staged\n');
  });

  it('concatenates real contributions in order', () => {
    const hooks = mergeGitHooks([
      { featureId: 'first', hook: 'pre-push', lines: ['first'] },
      { featureId: 'second', hook: 'pre-push', lines: ['second'] },
    ]);

    expect(hooks.get('pre-push')).toBe('first\nsecond\n');
  });

  it('rejects unknown hooks', () => {
    expect(() =>
      mergeGitHooks([{ featureId: 'x', hook: 'nope' as never, lines: ['echo nope'] }]),
    ).toThrow('Unsupported Git hook "nope"');
  });

  it('rejects duplicate identical lines from one feature', () => {
    expect(() =>
      mergeGitHooks([
        { featureId: 'husky', hook: 'pre-push', lines: ['bun run test'] },
        { featureId: 'husky', hook: 'pre-push', lines: ['bun run test'] },
      ]),
    ).toThrow('Conflicting Git hook "pre-push" from feature "husky"');
  });
});
