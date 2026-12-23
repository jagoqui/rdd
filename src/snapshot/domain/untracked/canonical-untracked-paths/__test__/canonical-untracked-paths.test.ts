import { canonicalUntrackedPaths } from '#snapshot/domain/untracked/canonical-untracked-paths/canonical-untracked-paths.ts';
import { UntrackedScopeRefusalError } from '#snapshot/domain/untracked/untracked-scope-refusal-error/untracked-scope-refusal.error.ts';

describe('canonicalUntrackedPaths', () => {
  it('sorts bytewise and keeps an empty list empty', () => {
    expect(canonicalUntrackedPaths(['b', 'a/z', 'a', 'é'])).toEqual(['a', 'a/z', 'b', 'é']);
    expect(canonicalUntrackedPaths([])).toEqual([]);
  });

  it.each(['', 'a\0b', 'a\\b', '/abs', '.', '..', 'a/./b', 'a/../b', 'a//b', 'a/', './a'])('refuses %j', (path) => {
    expect(() => canonicalUntrackedPaths(['ok', path])).toThrow(UntrackedScopeRefusalError);
  });

  it('names the offending path and the reason', () => {
    expect(() => canonicalUntrackedPaths(['a/../b'])).toThrow(
      expect.objectContaining({ reason: 'path_not_canonical', path: 'a/../b', code: 'untracked_scope_undiscoverable' }),
    );
  });

  it('refuses a duplicate', () => {
    expect(() => canonicalUntrackedPaths(['a', 'b', 'a'])).toThrow('duplicate intended-untracked path "a"');
  });
});
