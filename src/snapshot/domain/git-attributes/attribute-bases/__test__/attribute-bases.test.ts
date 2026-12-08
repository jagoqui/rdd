import { attributeBases } from '#snapshot/domain/git-attributes/attribute-bases/attribute-bases.ts';

describe('attributeBases', () => {
  it('lists every directory from the root down to the parent of the path', () => {
    expect(attributeBases('a/b/c.txt')).toEqual(['', 'a', 'a/b']);
    expect(attributeBases('top.txt')).toEqual(['']);
  });
});
