import { asciiLower } from '#assessment/domain/risk-evidence/ascii-lower/ascii-lower.ts';

describe('asciiLower', () => {
  it.each([
    ['README.MD', 'readme.md'],
    ['already_lower', 'already_lower'],
    ['ÄB', 'Äb'],
    ['', ''],
  ])('lowers only ASCII letters of %o', (value, expected) => {
    expect(asciiLower(value)).toBe(expected);
  });
});
