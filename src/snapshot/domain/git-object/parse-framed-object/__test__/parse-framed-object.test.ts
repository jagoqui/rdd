import { parseFramedObject } from '#snapshot/domain/git-object/parse-framed-object/parse-framed-object.ts';

describe('parseFramedObject', () => {
  it('splits the "<type> <size>\\0" header from the content', () => {
    const object = parseFramedObject(Buffer.from('blob 2\0hi'));

    expect(object.type).toBe('blob');
    expect(Buffer.from(object.content).toString()).toBe('hi');
  });

  it('rejects an unknown object type', () => {
    expect(() => parseFramedObject(Buffer.from('ofs-delta 1\0x'))).toThrow('corrupt loose object header: "ofs-delta"');
  });
});
