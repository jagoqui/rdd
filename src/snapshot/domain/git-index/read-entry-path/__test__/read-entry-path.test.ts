import type { IndexCursor, IndexVersion } from '#snapshot/domain/git-index/git-index.model.ts';
import { readEntryPath } from '#snapshot/domain/git-index/read-entry-path/read-entry-path.ts';

const cursorFor = (version: IndexVersion, bytes: ReadonlyArray<number>, end = bytes.length): IndexCursor => {
  const data = new Uint8Array(bytes);
  return { data, view: new DataView(data.buffer), version, end };
};

const text = (bytes: Uint8Array): string => Buffer.from(bytes).toString();
const ascii = (value: string): Array<number> => [...Buffer.from(value)];

describe('readEntryPath', () => {
  it('reads a NUL-padded v2/v3 path and skips to the next 8-byte boundary', () => {
    const cursor = cursorFor(2, [...new Array<number>(62).fill(9), ...ascii('ab'), 0, 0, 0, 0, 0, 0, 7]);

    const path = readEntryPath(cursor, 0, 62, new Uint8Array());

    expect(text(path.bytes)).toBe('ab');
    expect(path.next).toBe(72);
  });

  it('rebuilds a v4 path from the previous path and a stripped suffix', () => {
    const cursor = cursorFor(4, [2, ...ascii('cd'), 0]);

    const path = readEntryPath(cursor, 0, 0, Buffer.from('src/ab'));

    expect(text(path.bytes)).toBe('src/cd');
    expect(path.next).toBe(4);
  });

  it('decodes multi-byte v4 strip lengths', () => {
    const previous = Buffer.from('x'.repeat(200));
    const cursor = cursorFor(4, [0x80, 0x48, ...ascii('y'), 0]);

    expect(text(readEntryPath(cursor, 0, 0, previous).bytes)).toBe('y');
  });

  it('rejects a v4 strip length that runs past the end of the data', () => {
    expect(() => readEntryPath(cursorFor(4, [0x80]), 0, 0, new Uint8Array())).toThrow('truncated or corrupt');
  });

  it('rejects a v4 strip longer than the previous path', () => {
    expect(() => readEntryPath(cursorFor(4, [3, 0x61, 0]), 0, 0, Buffer.from('ab'))).toThrow('truncated or corrupt');
  });

  it.each([
    ['a missing terminator', cursorFor(2, ascii('abc'))],
    ['a terminator inside the checksum', cursorFor(3, [...ascii('abc'), 0], 2)],
  ])('rejects %s', (_, cursor) => {
    expect(() => readEntryPath(cursor, 0, 0, new Uint8Array())).toThrow('truncated or corrupt');
  });
});
