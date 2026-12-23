import type { ReviewStartPorts } from '#review-start/application/ports/review-start-ports.port.ts';
import type {
  StartAssessment,
  StartAssessmentInput,
  StartSuppression,
} from '#review-start/application/ports/start-assessor.port.ts';
import type {
  BoundaryStopCode,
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
  ...(request.workspaceOverlay === undefined ? {} : { workspaceOverlay: request.workspaceOverlay }),
  ...(request.projection === undefined ? {} : { projection: request.projection }),
  ...(request.untracked === undefined ? {} : { untracked: request.untracked }),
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

const boundaryStopCode = (suppression: StartSuppression): BoundaryStopCode =>
  suppression === 'passive_delta' ? 'acknowledged_predecessor_passive_delta' : 'acknowledged_boundary_reaches_head';

// A lineage already holding this exact START is live authority (an unreadable one too): the stop only withholds a fresh offer.
const boundaryStop = async (
  ports: Pick<ReviewStartPorts, 'records' | 'worktree'>,
  { suppression, candidate }: StartAssessment,
): Promise<PreparedCandidate | undefined> => {
  if (suppression === undefined) {
    return undefined;
  }
  const lineage = ports.records.lineageFor({ worktree: ports.worktree, targetIdentity: candidate.identity });
  const live = await ports.records.read(lineage).then(
    (record) => record !== undefined,
    () => true,
  );
  return live ? undefined : { kind: 'boundary_stop', code: boundaryStopCode(suppression), target: candidate };
};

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
  ports: Pick<ReviewStartPorts, 'assessor' | 'records' | 'worktree'>,
  request: CandidateRequest,
): Promise<PreparedCandidate> => {
  const outcome = await ports.assessor.assess(assessInput(request));
  if (outcome.kind === 'refused') {
    return {
      kind: 'refused',
      reason: outcome.reason,
      ...(outcome.untracked === undefined ? {} : { untracked: outcome.untracked }),
    };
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
  const stop = await boundaryStop(ports, assessment);
  if (stop !== undefined) {
    return stop;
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
