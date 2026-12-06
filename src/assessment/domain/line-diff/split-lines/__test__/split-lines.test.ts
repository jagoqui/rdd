import { splitLines } from '#assessment/domain/line-diff/split-lines/split-lines.ts';

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);
const decodeAll = (lines: ReadonlyArray<Uint8Array>): Array<string> =>
  lines.map((line) => new TextDecoder().decode(line));

describe('splitLines', () => {
  it('returns no lines for empty content', () => {
    expect(splitLines(new Uint8Array())).toEqual([]);
  });

  it('keeps the line terminator on every line', () => {
    expect(decodeAll(splitLines(encode('a\nb\n\nc\n')))).toEqual(['a\n', 'b\n', '\n', 'c\n']);
  });

  it('keeps a final line without terminator', () => {
    expect(decodeAll(splitLines(encode('a\nb')))).toEqual(['a\n', 'b']);
  });

  it('keeps carriage returns as part of the line', () => {
    expect(decodeAll(splitLines(encode('a\r\nb')))).toEqual(['a\r\n', 'b']);
  });
});
