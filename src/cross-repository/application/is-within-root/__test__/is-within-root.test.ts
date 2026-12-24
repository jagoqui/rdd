import { isWithinRoot } from '#cross-repository/application/is-within-root/is-within-root.ts';

describe('isWithinRoot', () => {
  it.each([
    ['/work', '/work', true],
    ['/work', '/work/a', true],
    ['/work', '/work/a/b', true],
    ['/work', '/workshop', false],
    ['/work', '/other', false],
    ['/work/a', '/work', false],
    ['/work', '/work/../etc', false],
    ['/work', '/work/..hidden', true],
  ])('root %s and candidate %s is %s', (root, candidate, expected) => {
    expect(isWithinRoot(root, candidate)).toBe(expected);
  });
});
