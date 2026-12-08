import type { RecordRequestInput } from '#review-start/application/build-record-request/build-record-request.model.ts';
import type { StartRecordRequest } from '#review-start/application/ports/start-record-store.port.ts';
import { correctionBudget } from '#review-start/domain/correction-budget/correction-budget/correction-budget.ts';

export const buildRecordRequest = ({
  worktree,
  lineage,
  assessment,
  choice,
  closure,
  agent,
  reviewer,
}: RecordRequestInput): StartRecordRequest => ({
  lineage,
  status: closure.status,
  worktree,
  target: assessment.candidate,
  tier: assessment.risk,
  lenses: choice.lenses,
  ...(choice.lensesReason === undefined ? {} : { lensesReason: choice.lensesReason }),
  ...(assessment.escalation === undefined ? {} : { escalation: assessment.escalation }),
  correctionBudget: correctionBudget(assessment.changedLines),
  changedLines: assessment.changedLines,
  ...(agent === undefined ? {} : { agent }),
  ...(reviewer === undefined ? {} : { reviewer }),
  consentChannel: closure.consentChannel,
  ...(closure.status === 'approved' ? { acknowledgementToken: closure.acknowledgementToken } : {}),
});
