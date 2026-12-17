export const GIT_HOOK_NAMES = [
  'applypatch-msg',
  'commit-msg',
  'post-applypatch',
  'post-checkout',
  'post-commit',
  'post-merge',
  'post-rewrite',
  'pre-applypatch',
  'pre-auto-gc',
  'pre-commit',
  'pre-merge-commit',
  'pre-push',
  'pre-rebase',
  'prepare-commit-msg',
] as const;

export type GitHookName = (typeof GIT_HOOK_NAMES)[number];

export interface GitHookContribution {
  featureId: string;
  hook: GitHookName;
  lines: readonly string[];
  placeholder?: boolean;
}

interface HookBucket {
  placeholders: string[];
  real: Array<{ featureId: string; lines: string[] }>;
}

/**
 * Merges structured hook contributions into hook file contents.
 *
 * Placeholders are dropped whenever at least one real contribution targets the
 * hook. Real contributions concatenate in contribution order. Unknown hook
 * names and duplicate identical contributions from one feature are errors.
 *
 * @param contributions Hook contributions in deterministic feature order.
 * @returns Hook file contents keyed by hook name.
 */
export function mergeGitHooks(
  contributions: readonly GitHookContribution[],
): Map<GitHookName, string> {
  const buckets = new Map<GitHookName, HookBucket>();

  contributions.forEach((contribution) => {
    if (!(GIT_HOOK_NAMES as readonly string[]).includes(contribution.hook)) {
      throw new Error(`Unsupported Git hook "${contribution.hook}"`);
    }

    const bucket = buckets.get(contribution.hook) ?? { placeholders: [], real: [] };

    if (contribution.lines.length === 0) {
      throw new Error(`Git hook "${contribution.hook}" has no lines`);
    }

    if (contribution.placeholder) {
      bucket.placeholders.push(...contribution.lines);
    } else {
      const duplicate = bucket.real.some(
        (entry) =>
          entry.featureId === contribution.featureId
          && entry.lines.length === contribution.lines.length
          && entry.lines.every((line, index) => line === contribution.lines[index]),
      );

      if (duplicate) {
        throw new Error(
          `Conflicting Git hook "${contribution.hook}" from feature "${contribution.featureId}"`,
        );
      }

      bucket.real.push({
        featureId: contribution.featureId,
        lines: [...contribution.lines],
      });
    }

    buckets.set(contribution.hook, bucket);
  });

  const output = new Map<GitHookName, string>();

  buckets.forEach((bucket, hook) => {
    const lines =
      bucket.real.length > 0 ? bucket.real.flatMap((entry) => entry.lines) : bucket.placeholders;

    output.set(hook, `${lines.join('\n')}\n`);
  });

  return output;
}
