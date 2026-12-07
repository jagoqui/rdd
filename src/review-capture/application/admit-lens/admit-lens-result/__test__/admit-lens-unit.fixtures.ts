import type { AdmitLensInput } from '#review-capture/application/admit-lens/admit-lens.model.ts';
import { checkFindingScope } from '#review-capture/domain/admission/check-finding-scope/check-finding-scope.ts';
import { checkInspectionCoverage } from '#review-capture/domain/admission/check-inspection-coverage/check-inspection-coverage.ts';
import { checkInspectionStatus } from '#review-capture/domain/admission/check-inspection-status/check-inspection-status.ts';
import { applyCausality } from '#review-capture/domain/causality/apply-causality/apply-causality.ts';
import { canonicalizeLensResult } from '#review-capture/domain/lens-result/canonicalize-lens-result/canonicalize-lens-result.ts';
import { computeArtifactDigest } from '#review-capture/domain/lens-result/compute-artifact-digest/compute-artifact-digest.ts';
import { computeResultHash } from '#review-capture/domain/lens-result/compute-result-hash/compute-result-hash.ts';
import { evidenceReportsUnavailableInspection } from '#review-capture/domain/lens-result/evidence-reports-unavailable-inspection/evidence-reports-unavailable-inspection.ts';
import { extractJsonObject } from '#review-capture/domain/lens-result/extract-json-object/extract-json-object.ts';
import type { LensFinding, LensResult } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import { toLensResultWire } from '#review-capture/domain/lens-result/to-lens-result-wire/to-lens-result-wire.ts';
import { checkResultEcho } from '#review-capture/domain/role-binding/check-result-echo/check-result-echo.ts';
import { resolveLensBinding } from '#review-capture/domain/role-binding/resolve-lens-binding/resolve-lens-binding.ts';

export const SUBJECT = `sha256:${'2'.repeat(64)}`;
export const changedLines = { addedLines: () => undefined, lineCount: () => undefined, isDegraded: () => false };
export const input = (overrides: Partial<AdmitLensInput> = {}): AdmitLensInput => ({
  raw: 'raw model text',
  binding: {
    lineage: 'review-0123456789abcdef',
    revision: `sha256:${'1'.repeat(64)}`,
    subjectHash: SUBJECT,
    role: 'lens',
    lens: 'reliability',
    order: 2,
  },
  manifestPaths: ['internal/a.go', 'internal/b.go'],
  changedLines,
  ...overrides,
});
export const finding: LensFinding = {
  id: 'R3-001',
  severity: 'BLOCKER',
  location: { path: 'internal/a.go', startLine: 7, endLine: 7 },
  claim: 'c',
  proofRefs: ['p'],
  evidenceClass: 'deterministic',
  causalDisposition: 'introduced',
};
export const downgraded: LensFinding = { ...finding, causalDisposition: 'unknown' };
export const result: LensResult = {
  inspection: { status: 'completed', paths: ['internal/a.go', 'internal/b.go'] },
  findings: [finding],
  evidence: ['inspected both paths'],
};
export const value = { extracted: true };

export const primeStages = (): void => {
  vi.mocked(resolveLensBinding).mockReturnValue({ kind: 'bound', lens: 'reliability', order: 2 });
  vi.mocked(extractJsonObject).mockReturnValue({ kind: 'extracted', json: '{}', value });
  vi.mocked(parseLensResult).mockReturnValue({ kind: 'parsed', value: result });
  vi.mocked(checkResultEcho).mockReturnValue(undefined);
  vi.mocked(checkInspectionStatus).mockReturnValue(undefined);
  vi.mocked(checkInspectionCoverage).mockReturnValue(undefined);
  vi.mocked(evidenceReportsUnavailableInspection).mockReturnValue(false);
  vi.mocked(checkFindingScope).mockReturnValue(undefined);
  vi.mocked(applyCausality).mockReturnValue({ kind: 'applied', findings: [downgraded], downgraded: ['R3-001'] });
  vi.mocked(toLensResultWire).mockReturnValue({ wire: true });
  vi.mocked(canonicalizeLensResult).mockReturnValue('{"wire":true}');
  vi.mocked(computeResultHash).mockReturnValue('sha256:result');
  vi.mocked(computeArtifactDigest).mockReturnValue('sha256:artifact');
};
