import { beforeAll, describe, expect, it } from 'bun:test';

import { assertGeneratedProject } from './helpers/expectations';
import { generateGoldenProjectFiles, readGoldenFixture } from './helpers/golden';
import { GOLDEN_CASES } from './helpers/golden-cases';
import { loadTemplateSeed, type TemplateSeed } from './helpers/matrix-filesystem';

let seed: TemplateSeed;

beforeAll(async () => {
  seed = await loadTemplateSeed();
});

describe('golden projects', () => {
  describe('when describing canonical feature combinations', () => {
    it('covers every feature dimension with unique cases', () => {
      const ids = GOLDEN_CASES.map((testCase) => testCase.id);
      const runners = new Set(
        GOLDEN_CASES.map(({ combination }) => combination.features.testRunner),
      );
      const locations = new Set(
        GOLDEN_CASES.map(({ combination }) => combination.features.testLocation),
      );
      const managers = new Set(GOLDEN_CASES.map(({ combination }) => combination.packageManager));
      const presets = new Set(
        GOLDEN_CASES.filter(({ combination }) => combination.features.eslint).map(
          ({ combination }) => combination.features.eslintPreset,
        ),
      );

      expect(GOLDEN_CASES).toHaveLength(12);
      expect(new Set(ids).size).toBe(ids.length);
      expect([...runners].sort()).toEqual(['bun-test', 'jest', 'node-test', 'vitest']);
      expect([...locations].sort()).toEqual(['colocated', 'src-tests', 'tests']);
      expect([...managers].sort()).toEqual(['bun', 'npm', 'pnpm', 'yarn']);
      expect([...presets].sort()).toEqual([
        'browser',
        'next',
        'node',
        'react',
        'sharedNodeAndBrowser',
        'vue',
      ]);

      expect(GOLDEN_CASES.some(({ combination }) => combination.features.commitlint)).toBe(true);
      expect(GOLDEN_CASES.some(({ combination }) => combination.features.lintStaged)).toBe(true);
      expect(GOLDEN_CASES.some(({ combination }) => combination.features.huskyQuality)).toBe(true);
      expect(
        GOLDEN_CASES.some(
          ({ combination }) =>
            combination.features.husky
            && !combination.features.commitlint
            && !combination.features.lintStaged
            && !combination.features.huskyQuality,
        ),
      ).toBe(true);
      expect(GOLDEN_CASES.some(({ combination }) => combination.features.semanticRelease)).toBe(
        true,
      );
      expect(GOLDEN_CASES.some(({ combination }) => combination.features.typescript)).toBe(true);
      expect(GOLDEN_CASES.some(({ combination }) => !combination.features.typescript)).toBe(true);
      expect(
        GOLDEN_CASES.some(
          ({ combination }) =>
            combination.features.react && combination.features.reactMinVersion === '16.8',
        ),
      ).toBe(true);
      expect(
        GOLDEN_CASES.some(
          ({ combination }) =>
            combination.features.react && combination.features.reactMinVersion !== '16.8',
        ),
      ).toBe(true);
    });
  });

  describe('when generating canonical projects', () => {
    GOLDEN_CASES.forEach((testCase) => {
      it(`matches the golden fixture for ${testCase.id}`, async () => {
        const actual = await generateGoldenProjectFiles(testCase, seed);
        const expected = await readGoldenFixture(testCase.id);
        const expectedPaths = [...expected.keys()].sort();

        assertGeneratedProject(testCase.combination, actual);
        expect([...actual.keys()].sort()).toEqual(expectedPaths);

        for (const path of expectedPaths) {
          expect({ contents: expected.get(path), path }).toEqual({
            contents: actual.get(path),
            path,
          });
        }
      });
    });
  });
});
