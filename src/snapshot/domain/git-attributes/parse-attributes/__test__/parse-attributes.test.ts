import { globToRegExp } from '#snapshot/domain/git-attributes/glob-to-regexp/glob-to-regexp.ts';
import { parseAttributes } from '#snapshot/domain/git-attributes/parse-attributes/parse-attributes.ts';

vi.mock('#snapshot/domain/git-attributes/glob-to-regexp/glob-to-regexp.ts');

describe('parseAttributes', () => {
  beforeEach(() => {
    vi.mocked(globToRegExp).mockReturnValue(/matcher/);
  });

  it('parses set, unset, unspecified and valued attributes', () => {
    const [rule] = parseAttributes('*.txt text -diff !eol eol=crlf\n');

    expect(rule?.basenameOnly).toBe(true);
    expect(rule?.assignments).toEqual([
      ['text', true],
      ['diff', false],
      ['eol', undefined],
      ['eol', 'crlf'],
    ]);
    expect(globToRegExp).toHaveBeenCalledWith('*.txt');
  });

  it('expands the builtin binary macro', () => {
    expect(parseAttributes('*.png binary')[0]?.assignments).toEqual([
      ['binary', true],
      ['diff', false],
      ['merge', false],
      ['text', false],
    ]);
  });

  it('anchors patterns with a slash and strips the leading slash', () => {
    const rules = parseAttributes('/root.txt text\r\nsub/*.md text\n');

    expect(rules.map((rule) => rule.basenameOnly)).toEqual([false, false]);
    expect(globToRegExp).toHaveBeenCalledWith('root.txt');
    expect(globToRegExp).toHaveBeenCalledWith('sub/*.md');
  });

  it('skips comments, blank lines, macro definitions, negative and directory patterns', () => {
    expect(parseAttributes('# c\n\n[attr]mine text\n!*.txt text\ndir/ text\n')).toEqual([]);
  });
});
