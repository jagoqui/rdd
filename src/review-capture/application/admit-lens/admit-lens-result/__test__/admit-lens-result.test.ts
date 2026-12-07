import {
  changedLines,
  downgraded,
  input,
  primeStages,
  result,
  SUBJECT,
  value,
} from '#review-capture/application/admit-lens/admit-lens-result/__test__/admit-lens-unit.fixtures.ts';
import { admitLensResult } from '#review-capture/application/admit-lens/admit-lens-result/admit-lens-result.ts';
import { checkFindingScope } from '#review-capture/domain/admission/check-finding-scope/check-finding-scope.ts';
import { checkInspectionCoverage } from '#review-capture/domain/admission/check-inspection-coverage/check-inspection-coverage.ts';
import { checkInspectionStatus } from '#review-capture/domain/admission/check-inspection-status/check-inspection-status.ts';
import { applyCausality } from '#review-capture/domain/causality/apply-causality/apply-causality.ts';
import { DIFF_CAP_BYTES } from '#review-capture/domain/context-limits/context-limits.constants.ts';
import { canonicalizeLensResult } from '#review-capture/domain/lens-result/canonicalize-lens-result/canonicalize-lens-result.ts';
import { computeArtifactDigest } from '#review-capture/domain/lens-result/compute-artifact-digest/compute-artifact-digest.ts';
import { computeResultHash } from '#review-capture/domain/lens-result/compute-result-hash/compute-result-hash.ts';
import { extractJsonObject } from '#review-capture/domain/lens-result/extract-json-object/extract-json-object.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import { toLensResultWire } from '#review-capture/domain/lens-result/to-lens-result-wire/to-lens-result-wire.ts';
import { checkResultEcho } from '#review-capture/domain/role-binding/check-result-echo/check-result-echo.ts';

vi.mock('#review-capture/domain/role-binding/resolve-lens-binding/resolve-lens-binding.ts');
vi.mock('#review-capture/domain/lens-result/extract-json-object/extract-json-object.ts');
vi.mock('#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts');
vi.mock('#review-capture/domain/role-binding/check-result-echo/check-result-echo.ts');
vi.mock('#review-capture/domain/admission/check-inspection-status/check-inspection-status.ts');
vi.mock('#review-capture/domain/admission/check-inspection-coverage/check-inspection-coverage.ts');
vi.mock(
  '#review-capture/domain/lens-result/evidence-reports-unavailable-inspection/evidence-reports-unavailable-inspection.ts',
);
vi.mock('#review-capture/domain/admission/check-finding-scope/check-finding-scope.ts');
vi.mock('#review-capture/domain/causality/apply-causality/apply-causality.ts');
vi.mock('#review-capture/domain/lens-result/to-lens-result-wire/to-lens-result-wire.ts');
vi.mock('#review-capture/domain/lens-result/canonicalize-lens-result/canonicalize-lens-result.ts');
vi.mock('#review-capture/domain/lens-result/compute-result-hash/compute-result-hash.ts');
vi.mock('#review-capture/domain/lens-result/compute-artifact-digest/compute-artifact-digest.ts');

beforeEach(primeStages);

describe('admitLensResult', () => {
  it('admits the downgraded canonical value under the slot binding', () => {
    expect(admitLensResult(input())).toEqual({
      kind: 'admitted',
      role: {
        role: 'lens',
        lens: 'reliability',
        order: 2,
        subjectHash: SUBJECT,
        artifactDigest: 'sha256:artifact',
        resultHash: 'sha256:result',
        value: { wire: true },
      },
    });
  });

  it('threads each stage with its own inputs', () => {
    const request = input();

    admitLensResult(request);

    expect(extractJsonObject).toHaveBeenCalledWith('raw model text', DIFF_CAP_BYTES);
    expect(parseLensResult).toHaveBeenCalledWith(value, 'reliability');
    expect(checkResultEcho).toHaveBeenCalledWith(result, SUBJECT, 'reliability');
    expect(checkInspectionStatus).toHaveBeenCalledWith(result.inspection);
    expect(checkInspectionCoverage).toHaveBeenCalledWith(result.inspection.paths, request.manifestPaths);
    expect(applyCausality).toHaveBeenCalledWith(result.findings, changedLines);
    expect(toLensResultWire).toHaveBeenCalledWith({ ...result, findings: [downgraded] }, 'reliability', SUBJECT);
    expect(canonicalizeLensResult).toHaveBeenCalledWith({ wire: true });
    expect(computeResultHash).toHaveBeenCalledWith('{"wire":true}');
    expect(computeArtifactDigest).toHaveBeenCalledWith('raw model text');
  });

  it('judges proofs against the manifest when no repository path predicate is supplied', () => {
    admitLensResult(input());

    const scope = vi.mocked(checkFindingScope).mock.calls[0]?.[0];
    expect(scope?.findings).toBe(result.findings);
    expect(scope?.manifestPaths).toEqual(['internal/a.go', 'internal/b.go']);
    expect(scope?.isKnownPath('internal/b.go')).toBe(true);
    expect(scope?.isKnownPath('docs/other.md')).toBe(false);
  });

  it('judges proofs against the supplied repository path predicate', () => {
    const isKnownPath = (path: string) => path === 'docs/other.md';

    admitLensResult(input({ isKnownPath }));

    expect(vi.mocked(checkFindingScope).mock.calls[0]?.[0].isKnownPath).toBe(isKnownPath);
  });
});
