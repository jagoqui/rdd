import { hashObject } from '#snapshot/domain/git-object/hash-object/hash-object.ts';

describe('hashObject', () => {
  it('produces the object ids git produces', () => {
    expect(hashObject('blob', new Uint8Array())).toBe('e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
    expect(hashObject('tree', new Uint8Array())).toBe('4b825dc642cb6eb9a060e54bf8d69288fbee4904');
    expect(hashObject('blob', new TextEncoder().encode('hello\n'))).toBe('ce013625030ba8dba906f756967f9e9ca394464a');
  });
});
