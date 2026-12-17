import { generateGoldenProjectFiles, writeGoldenFixture } from './golden';
import { GOLDEN_CASES } from './golden-cases';
import { loadTemplateSeed } from './matrix-filesystem';

const seed = await loadTemplateSeed();

for (const testCase of GOLDEN_CASES) {
  const files = await generateGoldenProjectFiles(testCase, seed);

  await writeGoldenFixture(testCase.id, files);
  console.info(`Updated golden fixture ${testCase.id} (${files.size} files)`);
}
