import { internLines } from '#assessment/domain/line-diff/intern-lines/intern-lines.ts';

const lines = (...texts: Array<string>): Array<Uint8Array> => texts.map((text) => new TextEncoder().encode(text));

describe('internLines', () => {
  it('gives equal lines of both sides the same id', () => {
    const interned = internLines(lines('a\n', 'b\n', 'a\n'), lines('b\n', 'c\n'));

    expect([...interned.old]).toEqual([0, 1, 0]);
    expect([...interned.new]).toEqual([1, 2]);
  });

  it('distinguishes a final line without terminator', () => {
    const interned = internLines(lines('a'), lines('a\n'));

    expect(interned.old[0]).not.toBe(interned.new[0]);
  });

  it('keeps byte sequences that are invalid UTF-8 distinct', () => {
    const interned = internLines([Uint8Array.of(0xff, 0x0a)], [Uint8Array.of(0xfe, 0x0a)]);

    expect(interned.old[0]).not.toBe(interned.new[0]);
  });

  it('maps every byte value to a distinct key', () => {
    const everyByte = Array.from({ length: 256 }, (_unused, byte) => Uint8Array.of(byte));
    const interned = internLines(everyByte, []);

    expect(new Set(interned.old).size).toBe(256);
  });
});
