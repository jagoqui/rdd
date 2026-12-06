import type { Assessment } from '#assessment/domain/assessment/assessment.model.ts';
import { ASSESSMENT_SCHEMA_ID } from '#assessment/domain/assessment-wire/assessment-wire.constants.ts';
import type {
  AssessmentWire,
  NextTransitionRequest,
  WireReason,
} from '#assessment/domain/assessment-wire/assessment-wire.model.ts';
import { buildNextTransition } from '#assessment/domain/assessment-wire/build-next-transition/build-next-transition.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

const describeReason = ({ code, signal }: RiskReason, escalation: Assessment['escalation']): string | undefined => {
  if (code === 'agent_escalation' && escalation !== undefined) {
    return `item ${escalation.item.number} (${escalation.item.label}): ${escalation.reason}`;
  }
  return signal === undefined ? undefined : `signal: ${signal}`;
};

const toWireReason = (reason: RiskReason, escalation: Assessment['escalation']): WireReason => {
  const detail = describeReason(reason, escalation);
  return {
    code: reason.code,
    ...(reason.path === undefined ? {} : { path: reason.path }),
    ...(detail === undefined ? {} : { detail }),
  };
};

export const toAssessmentWire = (assessment: Assessment, request: NextTransitionRequest): AssessmentWire => ({
  schema: ASSESSMENT_SCHEMA_ID,
  risk: assessment.risk,
  reasons: assessment.reasons.map((reason) => toWireReason(reason, assessment.escalation)),
  changed_paths: assessment.changedPaths,
  changed_lines: assessment.changedLines,
  candidate: {
    kind: assessment.candidate.kind,
    ...(assessment.candidate.baseRef === undefined ? {} : { base_ref: assessment.candidate.baseRef }),
    consumed: assessment.candidate.consumed,
  },
  review_due: assessment.reviewDue,
  review_due_reason: assessment.reviewDueReason,
  ...(assessment.escalation === undefined
    ? {}
    : { escalation: { item: assessment.escalation.item.number, id: assessment.escalation.item.id } }),
  ...(assessment.reviewDue ? { next_transition: buildNextTransition(request) } : {}),
});
