import { parseIgnoreRules } from '#snapshot/domain/untracked/parse-ignore-rules/parse-ignore-rules.ts';

describe('parseIgnoreRules', () => {
  it('skips blank lines, comments and patterns that are empty once their markers are removed', () => {
    expect(parseIgnoreRules('\n# comment\n   \n!\n/\n!/\n')).toEqual([]);
  });

  it('reads negation, a trailing slash and the anchoring of each pattern', () => {
    const [plain, negated, directory, anchored, rooted] = parseIgnoreRules(
      '*.log\n!keep.log\nbuild/\nsrc/gen\n/root.txt\n',
    );

    expect(plain).toMatchObject({ negated: false, directoryOnly: false, basenameOnly: true });
    expect(negated).toMatchObject({ negated: true, basenameOnly: true });
    expect(directory).toMatchObject({ directoryOnly: true, basenameOnly: true });
    expect(anchored).toMatchObject({ basenameOnly: false });
    expect(anchored?.matcher.test('src/gen')).toBe(true);
    expect(rooted).toMatchObject({ basenameOnly: false });
    expect(rooted?.matcher.test('root.txt')).toBe(true);
  });

  it('drops unescaped trailing spaces and keeps escaped ones, `\\#` and `\\!`', () => {
    const [trailing, escapedSpace, hash, bang] = parseIgnoreRules('a.txt   \nb.txt\\ \n\\#c\n\\!d\n');

    expect(trailing?.matcher.test('a.txt')).toBe(true);
    expect(escapedSpace?.matcher.test('b.txt ')).toBe(true);
    expect(hash?.matcher.test('#c')).toBe(true);
    expect(bang).toMatchObject({ negated: false });
    expect(bang?.matcher.test('!d')).toBe(true);
  });

  it('accepts CRLF line endings', () => {
    expect(parseIgnoreRules('a\r\nb\r\n')).toHaveLength(2);
  });

  it('skips a pattern that cannot be compiled instead of failing the whole file', () => {
    const rules = parseIgnoreRules('[z-a]\nok.txt\n');

    expect(rules).toHaveLength(1);
    expect(rules[0]?.matcher.test('ok.txt')).toBe(true);
  });
});
