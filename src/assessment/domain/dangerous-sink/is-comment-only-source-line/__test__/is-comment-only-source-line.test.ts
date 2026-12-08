import { commentSyntaxFor } from '#assessment/domain/dangerous-sink/comment-syntax-for/comment-syntax-for.ts';
import { isCommentOnlySourceLine } from '#assessment/domain/dangerous-sink/is-comment-only-source-line/is-comment-only-source-line.ts';

vi.mock('#assessment/domain/dangerous-sink/comment-syntax-for/comment-syntax-for.ts');

const lineIn = (syntax: 'hash' | 'dash' | 'slash' | 'unknown', line: string): boolean => {
  vi.mocked(commentSyntaxFor).mockReturnValue(syntax);
  return isCommentOnlySourceLine('src/file', line);
};

describe('isCommentOnlySourceLine', () => {
  it('asks the comment syntax of the path it was given', () => {
    vi.mocked(commentSyntaxFor).mockReturnValue('hash');

    isCommentOnlySourceLine('src/run.py', '# note');

    expect(commentSyntaxFor).toHaveBeenCalledWith('src/run.py');
  });

  it.each([
    ['# note', true],
    ['   # indented note', true],
    ['run() # trailing note', false],
    ['', false],
  ])('hash comments: %j is comment-only %s', (line, expected) => {
    expect(lineIn('hash', line)).toBe(expected);
  });

  it.each([
    ['-- note', true],
    ['select 1 -- trailing note', false],
    ['# not a dash comment', false],
  ])('dash comments: %j is comment-only %s', (line, expected) => {
    expect(lineIn('dash', line)).toBe(expected);
  });

  it.each([
    ['// note', true],
    ['  // indented note', true],
    ['/* note */', true],
    ['/* open block', true],
    ['/* note */ eval(input)', false],
    ['/* note */   ', true],
    ['*/', true],
    ['*/   ', true],
    ['*/ eval(input)', false],
    ['*', true],
    ['* continuation', true],
    ['*\tcontinuation', true],
    ['*cmd = 1', false],
    ['eval(input) // trailing note', false],
    ['#include <stdio.h>', false],
  ])('slash comments: %j is comment-only %s', (line, expected) => {
    expect(lineIn('slash', line)).toBe(expected);
  });

  it.each(['# note', '// note', '-- note', '/* note */'])(
    'never skips a line of an unrecognized language: %s',
    (line) => {
      expect(lineIn('unknown', line)).toBe(false);
    },
  );
});
