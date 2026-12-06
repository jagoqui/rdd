import { isGeneratedGoldenPath } from '#assessment/domain/line-diff/is-generated-golden-path/is-generated-golden-path.ts';

describe('isGeneratedGoldenPath', () => {
  it.each([
    'testdata/golden/render.golden',
    'pkg/testdata/golden/render.golden',
    './testdata/golden/nested/dir/render.golden',
  ])('accepts %s', (path) => {
    expect(isGeneratedGoldenPath(path)).toBe(true);
  });

  it.each([
    'testdata/golden/render.txt',
    'mytestdata/golden/render.golden',
    'testdata/other/render.golden',
    'src/render.golden',
    'testdata/golden/render.golden.bak',
    'a\\testdata\\golden\\render.golden',
  ])('rejects %s', (path) => {
    expect(isGeneratedGoldenPath(path)).toBe(false);
  });
});
