import { trimWhitespace } from '#assessment/domain/passive-content/trim-whitespace/trim-whitespace.ts';

describe('trimWhitespace', () => {
  it.each([
    ['  prose \t', 'prose'],
    ['\r\nprose\r\n', 'prose'],
    ['\u0085prose\u0085', 'prose'],
    [' prose　', 'prose'],
    ['in side', 'in side'],
    ['   ', ''],
  ])('trims %j to %j', (value, expected) => {
    expect(trimWhitespace(value)).toBe(expected);
  });
});
