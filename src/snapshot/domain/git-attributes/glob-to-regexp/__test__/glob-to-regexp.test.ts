import { globToRegExp } from '#snapshot/domain/git-attributes/glob-to-regexp/glob-to-regexp.ts';

describe('globToRegExp', () => {
  it.each([
    ['*.txt', 'notes.txt', true],
    ['*.txt', 'dir/notes.txt', false],
    ['file?.md', 'file1.md', true],
    ['file?.md', 'file/.md', false],
    ['**/deep.ts', 'a/b/deep.ts', true],
    ['**/deep.ts', 'deep.ts', true],
    ['src/**', 'src/a/b', true],
    ['a/**/b', 'a/x/y/b', true],
    ['a/**/b', 'a/b', true],
    ['a**b', 'aXb', true],
    ['a**b', 'a/b', false],
    ['[abc].txt', 'b.txt', true],
    ['[!abc].txt', 'b.txt', false],
    ['[!abc].txt', 'd.txt', true],
    ['[a\\]x', 'ax', true],
    ['[a\\]x', '\\x', true],
    ['[x', '[x', true],
    ['\\*.txt', '*.txt', true],
    ['\\*.txt', 'a.txt', false],
    ['end\\', 'end\\', true],
    ['a.b+c(d)', 'a.b+c(d)', true],
    ['a.b', 'aXb', false],
    ['[[:digit:]]x', '7x', true],
    ['[[:digit:]]x', 'ax', false],
    ['[![:digit:]]x', 'ax', true],
    ['[[:alpha:][:digit:]]', 'Z', true],
    ['[[:alpha:][:digit:]]', '-', false],
    ['[]-]', ']', true],
    ['[]-]', '-', true],
    ['[]-]', 'a', false],
    ['[!]a]', 'b', true],
    ['[!]a]', ']', false],
    ['[^a]', 'b', true],
    ['[a-c]x', 'bx', true],
  ])('%j matches %j: %s', (pattern, subject, expected) => {
    expect(globToRegExp(pattern).test(subject)).toBe(expected);
  });
});
