import { escapedBacktick } from '#assessment/domain/passive-content/escaped-backtick/escaped-backtick.ts';

describe('escapedBacktick', () => {
  it.each([
    ['a`b', 1, false],
    ['a\\`b', 2, true],
    ['a\\\\`b', 3, false],
    ['a\\\\\\`b', 4, true],
    ['`b', 0, false],
  ])('judges the backtick of %j at %i as escaped=%s', (value, index, expected) => {
    expect(escapedBacktick(value, index)).toBe(expected);
  });
});
