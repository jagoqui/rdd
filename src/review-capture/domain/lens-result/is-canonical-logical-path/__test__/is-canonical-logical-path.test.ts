import { isCanonicalLogicalPath } from '#review-capture/domain/lens-result/is-canonical-logical-path/is-canonical-logical-path.ts';

describe('isCanonicalLogicalPath', () => {
  it.each(['a.go', 'internal/a.go', 'docs/naïve guide.md', 'a/b/c.txt', 'Dockerfile', '.github/x.yml'])(
    'accepts %s',
    (path) => {
      expect(isCanonicalLogicalPath(path)).toBe(true);
    },
  );

  it.each(['', '/abs.go', './a.go', '../a.go', 'a/../b.go', 'a//b.go', 'a/', 'a/./b', 'a\\b.go', 'a\0b', '.', '..'])(
    'rejects %j',
    (path) => {
      expect(isCanonicalLogicalPath(path)).toBe(false);
    },
  );
});
