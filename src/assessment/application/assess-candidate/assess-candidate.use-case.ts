import type {
  AssessOutcome,
  AssessPorts,
  AssessRequest,
} from '#assessment/application/assess-candidate/assess-candidate.model.ts';
import { classifyChanges } from '#assessment/application/assess-candidate/classify-changes/classify-changes.ts';
import { judgeAcknowledgedBoundary } from '#assessment/application/judge-acknowledged-boundary/judge-acknowledged-boundary.ts';
import { readCandidateChanges } from '#assessment/application/read-candidate-changes/read-candidate-changes.ts';
import { applyEscalation } from '#assessment/domain/assessment/apply-escalation/apply-escalation.ts';
import { decideReviewDue } from '#assessment/domain/assessment/decide-review-due/decide-review-due.ts';
import { toAssessmentWire } from '#assessment/domain/assessment-wire/to-assessment-wire/to-assessment-wire.ts';
import { parseEscalation } from '#assessment/domain/escalation/parse-escalation/parse-escalation.ts';

export const assessCandidate = async (ports: AssessPorts, request: AssessRequest): Promise<AssessOutcome> => {
  const escalation = parseEscalation({ item: request.escalateItem, reason: request.escalateReason });
  if (escalation.kind === 'invalid') {
    return { outcome: 'refused', reason: escalation.fault };
  }
  const resolution = await ports.candidates.resolve({
    ...(request.baseRef === undefined ? {} : { baseRef: request.baseRef }),
    committedOnly: request.committedOnly ?? false,
    ...(request.projection === undefined ? {} : { projection: request.projection }),
    ...(request.untracked === undefined ? {} : { untracked: request.untracked }),
  });
  if (resolution.kind === 'refused') {
    return { outcome: 'refused', reason: resolution.reason };
  }
  const { candidate } = resolution;
  const changes = await readCandidateChanges(ports.objects, candidate.baseTree, candidate.candidateTree);
  if (changes.length === 0) {
    return { outcome: 'refused', reason: 'no_pending_changes' };
  }
  const consumed = await ports.consumption.isConsumed(candidate.identity);
  const suppression = consumed
    ? undefined
    : await judgeAcknowledgedBoundary(ports, { candidate, committedOnly: request.committedOnly ?? false });
  const { risk, reasons, escalation: applied } = applyEscalation(await classifyChanges(changes), escalation);
  const assessment = {
    risk,
    reasons,
    changedPaths: changes.length,
    changedLines: changes.reduce((sum, { stat }) => sum + stat.additions + stat.deletions, 0),
    candidate: {
      kind: candidate.kind,
      ...(candidate.baseRef === undefined ? {} : { baseRef: candidate.baseRef }),
      consumed,
    },
    // Like the reference, a passive delta after an acknowledged boundary is already reviewed; `consumed` stays exact.
    ...decideReviewDue(consumed || suppression === 'passive_delta', risk),
    ...(applied === undefined ? {} : { escalation: applied }),
  };
  const wire = toAssessmentWire(assessment, {
    ...(request.agent === undefined ? {} : { agent: request.agent }),
    ...(candidate.baseRef === undefined ? {} : { baseRef: candidate.baseRef }),
  });
  return { outcome: 'assessed', assessment, wire, ...(suppression === undefined ? {} : { suppression }) };
};
