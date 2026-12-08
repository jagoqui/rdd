import fc from 'fast-check';

import { splitLines } from '#review-capture/domain/diff/split-lines/split-lines.ts';

describe('splitLines', () => {
  it('keeps the terminator on every line', () => {
    expect(splitLines('a\nb\n')).toEqual(['a\n', 'b\n']);
  });

  it('keeps a final line without a newline', () => {
    expect(splitLines('a\nb')).toEqual(['a\n', 'b']);
  });

  it('keeps carriage returns inside the line', () => {
    expect(splitLines('a\r\nb\r\n')).toEqual(['a\r\n', 'b\r\n']);
  });

  it('returns no lines for an empty text', () => {
    expect(splitLines('')).toEqual([]);
  });

  it('keeps blank lines', () => {
    expect(splitLines('\n\nx')).toEqual(['\n', '\n', 'x']);
  });

  it('concatenates back to the input', () => {
    fc.assert(fc.property(fc.string(), (text) => splitLines(text).join('') === text));
  });
});
