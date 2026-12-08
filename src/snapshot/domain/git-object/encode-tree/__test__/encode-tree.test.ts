import { encodeTree } from '#snapshot/domain/git-object/encode-tree/encode-tree.ts';

const OID_A = '11'.repeat(20);
const OID_B = '22'.repeat(20);

const render = (bytes: Uint8Array): string => Buffer.from(bytes).toString('latin1');

describe('encodeTree', () => {
  it('writes "<octal mode> <name>\\0<20 byte oid>" per entry', () => {
    const encoded = encodeTree([{ name: 'a.txt', mode: 0o100644, oid: OID_A }]);

    expect(render(encoded)).toBe(`100644 a.txt\0${Buffer.from(OID_A, 'hex').toString('latin1')}`);
  });

  it('sorts tree names as if they ended with a slash, like git', () => {
    const encoded = render(
      encodeTree([
        { name: 'a-b', mode: 0o100644, oid: OID_A },
        { name: 'a', mode: 0o40000, oid: OID_B },
        { name: 'a.c', mode: 0o100644, oid: OID_A },
      ]),
    );

    expect(encoded.indexOf('a-b')).toBeLessThan(encoded.indexOf('a.c'));
    expect(encoded.indexOf('a.c')).toBeLessThan(encoded.indexOf('40000 a\0'));
  });
});
