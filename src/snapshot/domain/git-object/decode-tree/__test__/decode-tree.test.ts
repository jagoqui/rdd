import { decodeTree } from '#snapshot/domain/git-object/decode-tree/decode-tree.ts';

const entryBytes = (mode: string, name: string, oid: string): Buffer =>
  Buffer.concat([Buffer.from(`${mode} ${name}\0`), Buffer.from(oid, 'hex')]);

describe('decodeTree', () => {
  it('decodes every entry of a tree object', () => {
    const content = Buffer.concat([
      entryBytes('100644', 'ñ.txt', '11'.repeat(20)),
      entryBytes('40000', 'dir', '22'.repeat(20)),
    ]);

    expect(decodeTree(content)).toEqual([
      { mode: 0o100644, name: 'ñ.txt', oid: '11'.repeat(20) },
      { mode: 0o40000, name: 'dir', oid: '22'.repeat(20) },
    ]);
  });

  it('decodes an empty tree', () => {
    expect(decodeTree(new Uint8Array())).toEqual([]);
  });

  it.each([
    ['no space', Buffer.from('100644')],
    ['no NUL', Buffer.from('100644 name')],
    ['a short oid', Buffer.concat([Buffer.from('100644 a\0'), Buffer.alloc(5)])],
  ])('rejects a corrupt tree with %s', (_, content) => {
    expect(() => decodeTree(content)).toThrow('corrupt tree object');
  });
});
