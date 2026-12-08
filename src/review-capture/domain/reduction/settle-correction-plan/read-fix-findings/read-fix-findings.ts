import type { RecordCapture } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { FixFinding } from '#review-capture/domain/correction-plan/correction-plan.model.ts';
import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import { SEVERITY_BY_WIRE } from '#review-capture/domain/review-finding/review-finding.constants.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

interface LensEntry {
  readonly lens: ReviewLens;
  readonly finding: LensFinding;
}

const readEntries = (value: Record<string, unknown>, lens: ReviewLens): ReadonlyArray<LensEntry> | undefined => {
  const parsed = parseLensResult(value, lens);
  return parsed.kind === 'rejected' || parsed.value.inspection.status !== 'completed'
    ? undefined
    : parsed.value.findings.map((finding) => ({ lens, finding }));
};

const toFixFinding = ({ lens, finding }: LensEntry): FixFinding | undefined => {
  const { evidenceClass, causalDisposition, proofRefs } = finding;
  if (evidenceClass === undefined || causalDisposition === undefined) {
    return undefined;
  }
  return {
    id: finding.id,
    lens,
    severity: SEVERITY_BY_WIRE[finding.severity],
    location: { path: finding.location.path, line: finding.location.startLine },
    claim: finding.claim,
    proofRefs,
    evidence: proofRefs.join('\n'),
    evidenceClass,
    causalDisposition,
  };
};

export const readFixFindings = ({
  admittedRoles,
  fixFindingIds,
}: RecordCapture): ReadonlyArray<FixFinding> | undefined => {
  const perLens = admittedRoles.flatMap(({ role, lens, value }) =>
    role === 'lens' && lens !== undefined ? [readEntries(value, lens)] : [],
  );
  if (!perLens.every((entries) => entries !== undefined)) {
    return undefined;
  }
  const entries = perLens.flat();
  const fixFindings = fixFindingIds.map((id) => {
    const entry = entries.find(({ finding }) => finding.id === id);
    return entry === undefined ? undefined : toFixFinding(entry);
  });
  return fixFindings.every((finding) => finding !== undefined) ? fixFindings : undefined;
};
