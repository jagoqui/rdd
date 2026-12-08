import type { IndexCursor } from '#snapshot/domain/git-index/git-index.model.ts';
import { readIndexExtensions } from '#snapshot/domain/git-index/read-index-extensions/read-index-extensions.ts';

const extension = (signature: string, payload: ReadonlyArray<number> = []): Array<number> => {
  const size = new DataView(new ArrayBuffer(4));
  size.setUint32(0, payload.length);
  return [...Buffer.from(signature), ...new Uint8Array(size.buffer), ...payload];
};

const cursorFor = (bytes: ReadonlyArray<number>): IndexCursor => {
  const data = new Uint8Array(bytes);
  return { data, view: new DataView(data.buffer), version: 2, end: data.length };
};

describe('readIndexExtensions', () => {
  it('skips optional extensions, whose signature starts with an uppercase letter', () => {
    expect(readIndexExtensions(cursorFor([...extension('TREE', [1, 2, 3]), ...extension('UNTR')]), 0)).toEqual([
      'TREE',
      'UNTR',
    ]);
  });

  it('returns nothing when there are no extensions', () => {
    expect(readIndexExtensions(cursorFor([]), 0)).toEqual([]);
  });

  it.each([
    ['link', 'split-index'],
    ['sdir', 'sparse-index'],
    ['zzzz', 'index-extension'],
    ['@abc', 'index-extension'],
  ])('refuses the mandatory extension %s as %s', (signature, feature) => {
    expect(() => readIndexExtensions(cursorFor(extension(signature)), 0)).toThrow(
      expect.objectContaining({ feature, detail: signature }),
    );
  });

  it('rejects trailing bytes that do not form an extension', () => {
    expect(() => readIndexExtensions(cursorFor([...extension('TREE'), 1, 2]), 0)).toThrow('truncated or corrupt');
  });
});
