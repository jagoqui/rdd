import type { TextStats } from '#snapshot/domain/eol/eol.model.ts';
import { isBinary } from '#snapshot/domain/eol/is-binary/is-binary.ts';

const stats = (overrides: Partial<TextStats>): TextStats => ({
  nul: 0,
  lonecr: 0,
  lonelf: 0,
  crlf: 0,
  printable: 128,
  nonprintable: 0,
  ...overrides,
});

describe('isBinary', () => {
  it.each([
    ['plain text', {}, false],
    ['a lone CR', { lonecr: 1 }, true],
    ['a NUL byte', { nul: 1 }, true],
    ['more than 1/128 non-printable', { nonprintable: 2 }, true],
    ['exactly 1/128 non-printable', { nonprintable: 1 }, false],
  ])('%s', (_, overrides, expected) => {
    expect(isBinary(stats(overrides))).toBe(expected);
  });
});
