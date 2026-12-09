import { confinePath } from '#tunnel/domain/confine-path/confine-path.ts';

const ROOT = '/repo/.git/rdd';

describe('confinePath against hostile paths', () => {
  it.each([
    '/repo/.git/rdd/../x',
    '/repo/.git/rdd-evil/a',
    '/repo/.git/rdd/a/../../../x',
    'relative/a',
    '/repo/.git/rdd\0/x',
    '/repo/.git/rdd/..\\..\\x',
    '/repo/.git/RDD/a',
  ])('refuses %j', (path) => {
    expect(() => confinePath(ROOT, path)).toThrow();
  });

  it.each([
    ['/repo/.git/rdd/%2e%2e/x', '/repo/.git/rdd/%2e%2e/x'],
    ['/repo/.git/rdd/./a', '/repo/.git/rdd/a'],
    ['/repo/.git/rdd/', '/repo/.git/rdd'],
  ])('keeps %j confined to the state subtree', (path, expected) => {
    expect(confinePath(ROOT, path)).toBe(expected);
  });
});
