import { resolveCandidateBasename } from '#review-capture/domain/admission/resolve-candidate-basename/resolve-candidate-basename.ts';

describe('resolveCandidateBasename', () => {
  const resolve = resolveCandidateBasename(['internal/a.go', 'internal/b.go', 'pkg/b.go', 'root.go', 'cmd/main.go']);

  it('resolves a basename that exactly one candidate path answers', () => {
    expect(resolve('a.go')).toBe('internal/a.go');
    expect(resolve('main.go')).toBe('cmd/main.go');
  });

  it('refuses a basename that two candidate paths answer', () => {
    expect(resolve('b.go')).toBeUndefined();
  });

  it('does not index a root file, which has no directory to drop', () => {
    expect(resolve('root.go')).toBeUndefined();
  });

  it('refuses a citation that already carries a directory prefix', () => {
    expect(resolve('internal/a.go')).toBeUndefined();
  });

  it('refuses an empty name and an unknown basename', () => {
    expect(resolve('')).toBeUndefined();
    expect(resolve('missing.go')).toBeUndefined();
  });

  it('keeps a basename ambiguous once a third path repeats it', () => {
    const three = resolveCandidateBasename(['a/x.go', 'b/x.go', 'c/x.go']);

    expect(three('x.go')).toBeUndefined();
  });

  it('resolves nothing for an empty manifest', () => {
    expect(resolveCandidateBasename([])('a.go')).toBeUndefined();
  });
});
