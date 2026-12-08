import fc from 'fast-check';

import { parseConfigValue } from '#snapshot/domain/git-config/parse-config-value/parse-config-value.ts';

const quote = (value: string): string =>
  `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\n', '\\n').replaceAll('\t', '\\t')}"`;

describe('parseConfigValue', () => {
  it.each([
    ['plain', 'plain'],
    ['  padded  ', 'padded'],
    ['inner   blanks\tkept', 'inner   blanks\tkept'],
    ['value # comment', 'value'],
    ['value ; comment', 'value'],
    ['"quoted # not a comment"', 'quoted # not a comment'],
    ['a "b c" d', 'a b c d'],
    ['line\\nbreak\\ttab\\bback', 'line\nbreak\ttab\bback'],
    ['escaped \\"quote\\" and \\\\', 'escaped "quote" and \\'],
    ['\\x unknown escape', 'x unknown escape'],
    ['dangling\\', 'dangling'],
    ['', ''],
  ])('parses %j as %j', (raw, expected) => {
    expect(parseConfigValue(raw)).toBe(expected);
  });

  it('reads back any value written in quoted form', () => {
    fc.assert(fc.property(fc.string(), (value) => parseConfigValue(quote(value)) === value));
  });

  it('never throws on arbitrary input', () => {
    fc.assert(fc.property(fc.string(), (raw) => typeof parseConfigValue(raw) === 'string'));
  });
});
