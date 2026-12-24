import { decideIgnore } from '#snapshot/domain/untracked/decide-ignore/decide-ignore.ts';
import { parseIgnoreRules } from '#snapshot/domain/untracked/parse-ignore-rules/parse-ignore-rules.ts';

const layer = (base: string, text: string) => ({ base, rules: parseIgnoreRules(text) });

describe('decideIgnore', () => {
  it('does not ignore a path that no rule names', () => {
    expect(decideIgnore([layer('', '*.log\n')], 'a.txt', false)).toBe('included');
    expect(decideIgnore([], 'a.txt', false)).toBe('included');
  });

  it('lets the last matching rule of a layer win', () => {
    const layers = [layer('', '*.log\n!keep.log\n')];

    expect(decideIgnore(layers, 'a.log', false)).toBe('ignored');
    expect(decideIgnore(layers, 'keep.log', false)).toBe('included');
    expect(decideIgnore([layer('', '!keep.log\n*.log\n')], 'keep.log', false)).toBe('ignored');
  });

  it('applies a directory-only rule to directories only', () => {
    const layers = [layer('', 'build/\n')];

    expect(decideIgnore(layers, 'build', true)).toBe('ignored');
    expect(decideIgnore(layers, 'build', false)).toBe('included');
  });

  it('matches a slash-free pattern on the basename at any depth and an anchored one from its base', () => {
    const layers = [layer('', 'cache\n/top.txt\nsrc/gen\n')];

    expect(decideIgnore(layers, 'a/b/cache', false)).toBe('ignored');
    expect(decideIgnore(layers, 'top.txt', false)).toBe('ignored');
    expect(decideIgnore(layers, 'a/top.txt', false)).toBe('included');
    expect(decideIgnore(layers, 'src/gen', false)).toBe('ignored');
    expect(decideIgnore(layers, 'x/src/gen', false)).toBe('included');
  });

  it('scopes a nested layer to its own directory and lets the deepest layer decide first', () => {
    const layers = [layer('pkg', '!debug.log\n'), layer('', '*.log\n')];

    expect(decideIgnore(layers, 'pkg/debug.log', false)).toBe('included');
    expect(decideIgnore(layers, 'pkg/other.log', false)).toBe('ignored');
    expect(decideIgnore(layers, 'debug.log', false)).toBe('ignored');
    expect(decideIgnore([layer('pkg', '*.tmp\n')], 'pkgx/a.tmp', false)).toBe('included');
  });
});
