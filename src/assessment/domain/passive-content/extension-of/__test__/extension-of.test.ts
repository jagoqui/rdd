import { extensionOf } from '#assessment/domain/passive-content/extension-of/extension-of.ts';

describe('extensionOf', () => {
  it.each([
    ['docs/guide.md', '.md'],
    ['docs/Guide.MDX', '.mdx'],
    ['archive.tar.gz', '.gz'],
    ['.md', '.md'],
    ['trailing.', '.'],
    ['docs.v2/readme', ''],
    ['Makefile', ''],
    ['', ''],
  ])('reads the lower-cased extension of %j as %j', (path, expected) => {
    expect(extensionOf(path)).toBe(expected);
  });
});
