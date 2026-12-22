import type { CaptureUpdate, RecordCapture } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { reduceLensPhase } from '#review-capture/domain/reduction/reduce-lens-phase/reduce-lens-phase.ts';
import { readAdmittedVerdicts } from '#review-capture/domain/refuter/read-admitted-verdicts/read-admitted-verdicts.ts';
import { readAdmittedFindings } from '#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

interface SettleLensPhaseInput {
  readonly lenses: ReadonlyArray<ReviewLens>;
  readonly capture: RecordCapture;
  readonly acknowledgementToken: string;
}

const readAllFindings = ({ admittedRoles }: RecordCapture): ReadonlyArray<ReviewFinding> | undefined => {
  const perLens = admittedRoles.flatMap(({ role, lens, value }) =>
    role === 'lens' && lens !== undefined ? [readAdmittedFindings(value, lens)] : [],
  );
  return perLens.every((findings) => findings !== undefined) ? perLens.flat() : undefined;
};

const readVerdicts = ({ admittedRoles }: RecordCapture) => {
  const refuter = admittedRoles.find(({ role }) => role === 'refuter');
  return refuter === undefined ? undefined : readAdmittedVerdicts(refuter.value);
};

export const settleLensPhase = ({ lenses, capture, acknowledgementToken }: SettleLensPhaseInput): CaptureUpdate => {
  if (capture.admittedRoles.filter(({ role }) => role === 'lens').length < lenses.length) {
    return { status: 'reviewing', capture };
  }
  const findings = readAllFindings(capture);
  if (findings === undefined) {
    return { status: 'escalated', capture };
  }
  const outcome = reduceLensPhase({ findings, verdicts: readVerdicts(capture) });
  return matchKind(outcome, {
    approved: (): CaptureUpdate => ({ status: 'approved', capture, acknowledgementToken }),
    escalated: () => ({ status: 'escalated', capture }),
    refuter_required: () => ({ status: 'reviewing', capture }),
    correction_required: ({ fixFindingIds }) => ({
      status: 'correction_required',
      capture: { ...capture, phaseEpoch: capture.phaseEpoch + 1, fixFindingIds },
    }),
  });
};
