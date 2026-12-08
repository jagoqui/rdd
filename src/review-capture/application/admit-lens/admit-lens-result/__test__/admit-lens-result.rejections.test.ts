import {
  input,
  primeStages,
  result,
} from '#review-capture/application/admit-lens/admit-lens-result/__test__/admit-lens-unit.fixtures.ts';
import { admitLensResult } from '#review-capture/application/admit-lens/admit-lens-result/admit-lens-result.ts';
import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import { checkFindingScope } from '#review-capture/domain/admission/check-finding-scope/check-finding-scope.ts';
import { checkInspectionCoverage } from '#review-capture/domain/admission/check-inspection-coverage/check-inspection-coverage.ts';
import { checkInspectionStatus } from '#review-capture/domain/admission/check-inspection-status/check-inspection-status.ts';
import { applyCausality } from '#review-capture/domain/causality/apply-causality/apply-causality.ts';
import { computeResultHash } from '#review-capture/domain/lens-result/compute-result-hash/compute-result-hash.ts';
import { evidenceReportsUnavailableInspection } from '#review-capture/domain/lens-result/evidence-reports-unavailable-inspection/evidence-reports-unavailable-inspection.ts';
import { extractJsonObject } from '#review-capture/domain/lens-result/extract-json-object/extract-json-object.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import { toLensResultWire } from '#review-capture/domain/lens-result/to-lens-result-wire/to-lens-result-wire.ts';
import { checkResultEcho } from '#review-capture/domain/role-binding/check-result-echo/check-result-echo.ts';
import { resolveLensBinding } from '#review-capture/domain/role-binding/resolve-lens-binding/resolve-lens-binding.ts';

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

describe('admitLensResult binding and evidence rejections', () => {
  it('rejects an invalid slot binding before reading the output', () => {
    vi.mocked(resolveLensBinding).mockReturnValue({ kind: 'rejected', reason: 'binding_mismatch', detail: 'slot' });

    expect(admitLensResult(input())).toEqual({ kind: 'rejected', reason: 'binding_mismatch', detail: 'slot' });
    expect(extractJsonObject).not.toHaveBeenCalled();
  });

  it('rejects evidence that reports an access failure under a completed inspection as incomplete', () => {
    vi.mocked(evidenceReportsUnavailableInspection).mockImplementation((text) => text === 'denied');
    vi.mocked(parseLensResult).mockReturnValue({
      kind: 'parsed',
      value: { ...result, evidence: ['fine', 'denied'] },
    });

    expect(admitLensResult(input())).toEqual({
      kind: 'rejected',
      reason: 'incomplete',
      detail:
        'evidence reports the candidate could not be inspected while inspection.status is completed; declare inspection.status incomplete with a reason instead',
    });
    expect(checkFindingScope).not.toHaveBeenCalled();
  });
});

describe('admitLensResult stage rejections', () => {
  it.each([
    [
      'the extraction',
      (rejection: Rejection) => vi.mocked(extractJsonObject).mockReturnValue(rejection),
      { kind: 'rejected', reason: 'ambiguous' },
      parseLensResult,
    ],
    [
      'the parser',
      (rejection: Rejection) => vi.mocked(parseLensResult).mockReturnValue(rejection),
      { kind: 'rejected', reason: 'unknown_field', detail: 'x' },
      checkResultEcho,
    ],
    [
      'the echo check',
      (rejection: Rejection) => vi.mocked(checkResultEcho).mockReturnValue(rejection),
      { kind: 'rejected', reason: 'binding_mismatch' },
      checkInspectionStatus,
    ],
    [
      'the status check',
      (rejection: Rejection) => vi.mocked(checkInspectionStatus).mockReturnValue(rejection),
      { kind: 'rejected', reason: 'incomplete' },
      checkInspectionCoverage,
    ],
    [
      'the coverage check',
      (rejection: Rejection) => vi.mocked(checkInspectionCoverage).mockReturnValue(rejection),
      { kind: 'rejected', reason: 'coverage' },
      checkFindingScope,
    ],
    [
      'the scope check',
      (rejection: Rejection) => vi.mocked(checkFindingScope).mockReturnValue(rejection),
      { kind: 'rejected', reason: 'out_of_scope' },
      applyCausality,
    ],
    [
      'the causality step',
      (rejection: Rejection) => vi.mocked(applyCausality).mockReturnValue(rejection),
      { kind: 'rejected', reason: 'malformed' },
      toLensResultWire,
    ],
  ] satisfies ReadonlyArray<[string, (rejection: Rejection) => unknown, Rejection, unknown]>)(
    'returns the rejection of %s and runs nothing after it',
    (_name, failWith, rejection, next) => {
      failWith(rejection);

      expect(admitLensResult(input())).toBe(rejection);
      expect(next).not.toHaveBeenCalled();
      expect(computeResultHash).not.toHaveBeenCalled();
    },
  );
});
