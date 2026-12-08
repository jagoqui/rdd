import { baseNameOf } from '#assessment/domain/passive-content/base-name-of/base-name-of.ts';

describe('baseNameOf', () => {
  it.each([
    ['docs/guide.md', 'guide.md'],
    ['guide.md', 'guide.md'],
    ['a/b/c/', ''],
    ['', ''],
  ])('reads the last segment of %j as %j', (path, expected) => {
    expect(baseNameOf(path)).toBe(expected);
  });
});
