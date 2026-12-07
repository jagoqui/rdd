import { checkFindingScope } from '#review-capture/domain/admission/check-finding-scope/check-finding-scope.ts';
import { findProofOffender } from '#review-capture/domain/admission/find-proof-offender/find-proof-offender.ts';
import { resolveCandidateBasename } from '#review-capture/domain/admission/resolve-candidate-basename/resolve-candidate-basename.ts';
import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';

vi.mock('#review-capture/domain/admission/find-proof-offender/find-proof-offender.ts');
vi.mock('#review-capture/domain/admission/resolve-candidate-basename/resolve-candidate-basename.ts');

const finding = (overrides: Partial<LensFinding> = {}): LensFinding => ({
  id: 'R3-001',
  severity: 'WARNING',
  location: { path: 'internal/a.go', startLine: 7, endLine: 7 },
  claim: 'c',
  proofRefs: ['diff: internal/a.go:7'],
  ...overrides,
});
const input = (findings: ReadonlyArray<LensFinding>, isKnownPath = (path: string) => path === 'internal/a.go') => ({
  findings,
  manifestPaths: ['internal/a.go', 'internal/b.go'],
  isKnownPath,
});

describe('checkFindingScope', () => {
  beforeEach(() => {
    vi.mocked(resolveCandidateBasename).mockReturnValue(() => undefined);
    vi.mocked(findProofOffender).mockReturnValue(undefined);
  });

  it('accepts findings located in the manifest with in scope proofs', () => {
    expect(checkFindingScope(input([finding(), finding({ id: 'R3-002' })]))).toBeUndefined();
    expect(resolveCandidateBasename).toHaveBeenCalledWith(['internal/a.go', 'internal/b.go']);
  });

  it('accepts no findings', () => {
    expect(checkFindingScope(input([]))).toBeUndefined();
  });

  it('rejects a repeated finding id as ambiguous', () => {
    expect(checkFindingScope(input([finding(), finding()]))).toEqual({
      kind: 'rejected',
      reason: 'ambiguous',
      detail: 'duplicate_finding_id: R3-001',
    });
  });

  it('rejects a location outside the manifest', () => {
    const outside = finding({ location: { path: 'unrelated/old.go', startLine: 3, endLine: 3 } });

    expect(checkFindingScope(input([outside]))).toEqual({
      kind: 'rejected',
      reason: 'out_of_scope',
      detail: 'finding_location_outside_candidate: R3-001',
    });
  });

  it('accepts a location named by a unique basename of the manifest', () => {
    vi.mocked(resolveCandidateBasename).mockReturnValue((name) => (name === 'a.go' ? 'internal/a.go' : undefined));
    const bare = finding({ location: { path: 'a.go', startLine: 7, endLine: 7 } });

    expect(checkFindingScope(input([bare]))).toBeUndefined();
  });

  it('rejects a location whose basename resolves outside the manifest', () => {
    vi.mocked(resolveCandidateBasename).mockReturnValue(() => 'elsewhere/a.go');
    const bare = finding({ location: { path: 'a.go', startLine: 7, endLine: 7 } });

    expect(checkFindingScope(input([bare]))).toMatchObject({ reason: 'out_of_scope' });
  });
});

describe('checkFindingScope rejections', () => {
  beforeEach(() => {
    vi.mocked(resolveCandidateBasename).mockReturnValue(() => undefined);
    vi.mocked(findProofOffender).mockReturnValue(undefined);
  });

  it('rejects a proof that cites a path outside the repository and names a safe token', () => {
    vi.mocked(findProofOffender).mockReturnValue('bogus.go:7');

    expect(checkFindingScope(input([finding()]))).toEqual({
      kind: 'rejected',
      reason: 'out_of_scope',
      detail: 'proof_path_out_of_scope: R3-001 bogus.go:7',
    });
  });

  it.each(['/home/private/leak.go:5', '../private/a.go:1', 'has space.go:1', `${'a'.repeat(300)}.go:1`, 'x\ny.go:2'])(
    'does not echo the unsafe offender %j',
    (offender) => {
      vi.mocked(findProofOffender).mockReturnValue(offender);

      expect(checkFindingScope(input([finding()]))).toEqual({
        kind: 'rejected',
        reason: 'out_of_scope',
        detail: 'proof_path_out_of_scope: R3-001',
      });
    },
  );

  it('checks every proof of every finding with the known path predicate and the basename resolver', () => {
    const resolver = () => undefined;
    vi.mocked(resolveCandidateBasename).mockReturnValue(resolver);
    const isKnown = (path: string) => path === 'internal/a.go';

    checkFindingScope(input([finding({ proofRefs: ['p1', 'p2'] })], isKnown));

    expect(findProofOffender).toHaveBeenNthCalledWith(1, 'p1', isKnown, resolver);
    expect(findProofOffender).toHaveBeenNthCalledWith(2, 'p2', isKnown, resolver);
  });
});
