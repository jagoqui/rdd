import { findProofOffender } from '#review-capture/domain/admission/find-proof-offender/find-proof-offender.ts';
import { parsePathReference } from '#review-capture/domain/admission/parse-path-reference/parse-path-reference.ts';
import { tokenizeReferences } from '#review-capture/domain/admission/tokenize-references/tokenize-references.ts';

vi.mock('#review-capture/domain/admission/tokenize-references/tokenize-references.ts');
vi.mock('#review-capture/domain/admission/parse-path-reference/parse-path-reference.ts');

const tokens = (...values: ReadonlyArray<string>) => values.map((value) => ({ value, quoted: false }));
const known =
  (...paths: ReadonlyArray<string>) =>
  (path: string) =>
    paths.includes(path);
const noBasename = () => undefined;

describe('findProofOffender', () => {
  beforeEach(() => {
    vi.mocked(tokenizeReferences).mockReturnValue(tokens('t1'));
  });

  it('finds no offender when every path reference is known', () => {
    vi.mocked(tokenizeReferences).mockReturnValue(tokens('t1', 't2'));
    vi.mocked(parsePathReference).mockReturnValue({ kind: 'path', path: 'a.go' });

    expect(findProofOffender('diff', known('a.go'), noBasename)).toBeUndefined();
  });

  it('ignores tokens that are not path references', () => {
    vi.mocked(parsePathReference).mockReturnValue({ kind: 'none' });

    expect(findProofOffender('diff', known(), noBasename)).toBeUndefined();
  });

  it('names the first malformed token verbatim', () => {
    vi.mocked(tokenizeReferences).mockReturnValue(tokens('ok', '../x.go:1'));
    vi.mocked(parsePathReference).mockReturnValueOnce({ kind: 'none' }).mockReturnValueOnce({ kind: 'malformed' });

    expect(findProofOffender('diff', known(), noBasename)).toBe('../x.go:1');
  });

  it('names a path that is unknown and has no basename resolution', () => {
    vi.mocked(parsePathReference).mockReturnValue({ kind: 'path', path: 'bogus.go' });

    expect(findProofOffender('diff', known('a.go'), noBasename)).toBe('t1');
  });

  it('accepts a basename that resolves to a known path', () => {
    vi.mocked(parsePathReference).mockReturnValue({ kind: 'path', path: 'a.go' });

    expect(findProofOffender('diff', known('internal/a.go'), () => 'internal/a.go')).toBeUndefined();
  });

  it('names a basename that resolves to an unknown path', () => {
    vi.mocked(parsePathReference).mockReturnValue({ kind: 'path', path: 'a.go' });

    expect(findProofOffender('diff', known(), () => 'internal/a.go')).toBe('t1');
  });

  it('tokenizes the proof it is given', () => {
    vi.mocked(parsePathReference).mockReturnValue({ kind: 'none' });
    findProofOffender('the proof text', known(), noBasename);

    expect(tokenizeReferences).toHaveBeenCalledWith('the proof text');
  });
});
