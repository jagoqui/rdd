import { parseConfig } from '#snapshot/domain/git-config/parse-config/parse-config.ts';
import { parseConfigValue } from '#snapshot/domain/git-config/parse-config-value/parse-config-value.ts';

vi.mock('#snapshot/domain/git-config/parse-config-value/parse-config-value.ts');

const key = (section: string, subsection: string, name: string): string => [section, subsection, name].join('\u0001');

describe('parseConfig', () => {
  beforeEach(() => {
    vi.mocked(parseConfigValue).mockImplementation((raw) => `<${raw}>`);
  });

  it('keys values by lowercased section, subsection and key', () => {
    const values = parseConfig(
      '[Core]\n\tAutoCRLF = input\n[remote "Origin"]\n\turl = x\n[branch.Main]\n\tremote = origin\n',
    );

    expect([...values]).toEqual([
      [key('core', '', 'autocrlf'), '<input>'],
      [key('remote', 'Origin', 'url'), '<x>'],
      [key('branch', 'main', 'remote'), '<origin>'],
    ]);
  });

  it('marks keys without a value as implicit true', () => {
    expect(parseConfig('[core]\n\tbare\n').get(key('core', '', 'bare'))).toBe('\u0000implicit-true');
  });

  it('accepts an assignment on the header line and unescapes subsections', () => {
    const values = parseConfig('[section "a\\"b"] key = 1\r\n');

    expect(values.get(key('section', 'a"b', 'key'))).toBe('<1>');
  });

  it('joins backslash-continued lines before parsing the value', () => {
    parseConfig('[core]\n\tkey = one \\\ntwo\n\tescaped = a\\\\\n');

    expect(parseConfigValue).toHaveBeenCalledWith('one two');
    expect(parseConfigValue).toHaveBeenCalledWith('a\\\\');
  });

  it('keeps a trailing backslash on the last line', () => {
    parseConfig('[core]\n\tkey = end\\');

    expect(parseConfigValue).toHaveBeenCalledWith('end\\');
  });

  it('ignores comments, blank lines, keys outside a section, bad headers and invalid keys', () => {
    const values = parseConfig('orphan = 1\n# comment\n; comment\n\n[bad header\n[core] # trailing\n\t9key = x\n');

    expect(values.size).toBe(0);
  });
});
