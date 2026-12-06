import type { ReviewStartPorts } from '#review-start/application/ports/review-start-ports.port.ts';
import type { StartAssessmentInput } from '#review-start/application/ports/start-assessor.port.ts';
import type {
  CandidateRequest,
  PreparedCandidate,
} from '#review-start/application/prepare-candidate/prepare-candidate.model.ts';
import type { SelectLensesInput } from '#review-start/domain/lens-selection/lens-selection.model.ts';
import { selectLenses } from '#review-start/domain/lens-selection/select-lenses/select-lenses.ts';
import type { ReviewedTarget, ReviewTier } from '#review-start/domain/start-result/start-record.model.ts';
import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';
import { parseTargetEvidence } from '#review-start/domain/target-evidence/parse-target-evidence/parse-target-evidence.ts';

const assessInput = (request: CandidateRequest): StartAssessmentInput => ({
  ...(request.baseRef === undefined ? {} : { baseRef: request.baseRef }),
  ...(request.committedOnly === undefined ? {} : { committedOnly: request.committedOnly }),
  ...(request.escalateItem === undefined ? {} : { escalateItem: request.escalateItem }),
  ...(request.escalateReason === undefined ? {} : { escalateReason: request.escalateReason }),
  ...(request.agent === undefined ? {} : { agent: request.agent }),
});

const lensInput = (risk: ReviewTier, request: CandidateRequest): SelectLensesInput => ({
  risk,
  ...(request.focus === undefined ? {} : { focus: request.focus }),
  ...(request.lenses === undefined ? {} : { lenses: request.lenses }),
  ...(request.lensesReason === undefined ? {} : { lensesReason: request.lensesReason }),
});

const checkEvidence = (token: string, candidate: ReviewedTarget): PreparedCandidate | undefined => {
  const parsed = parseTargetEvidence(token);
  if (parsed.kind === 'invalid') {
    return { kind: 'refused', reason: 'target_evidence_invalid' };
  }
  return formatTargetEvidence(parsed.evidence) === formatTargetEvidence(candidate)
    ? undefined
    : { kind: 'refused', reason: 'stale_target_identity' };
};

export const prepareCandidate = async (
  ports: Pick<ReviewStartPorts, 'assessor'>,
  request: CandidateRequest,
): Promise<PreparedCandidate> => {
  const outcome = await ports.assessor.assess(assessInput(request));
  if (outcome.kind === 'refused') {
    return { kind: 'refused', reason: outcome.reason };
  }
  const { assessment } = outcome;
  const evidenceFault =
    request.targetEvidence === undefined ? undefined : checkEvidence(request.targetEvidence, assessment.candidate);
  if (evidenceFault !== undefined) {
    return evidenceFault;
  }
  if (assessment.consumed) {
    return { kind: 'consumed', target: assessment.candidate };
  }
  const selection = selectLenses(lensInput(assessment.risk, request));
  if (selection.kind === 'invalid') {
    return { kind: 'refused', reason: selection.fault };
  }
  return {
    kind: 'ready',
    assessment,
    choice: {
      lenses: selection.lenses,
      ...(selection.lensesReason === undefined ? {} : { lensesReason: selection.lensesReason }),
    },
  };
};
