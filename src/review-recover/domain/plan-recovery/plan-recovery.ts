import type {
  RecoveryJudgement,
  RecoveryRefusal,
  SuccessorInput,
} from '#review-recover/domain/plan-recovery/plan-recovery.model.ts';
import type {
  RecoverableState,
  RecoverDisposition,
  RecoverTarget,
  SuccessorRequest,
} from '#review-recover/domain/recoverable-state/recoverable-state.model.ts';

// The predecessor status each disposition can leave. Active reviews are never recoverable: they are still running.
const recoverableStatus = (disposition: RecoverDisposition): RecoverableState['status'] => {
  if (disposition === 'scope_changed') {
    return 'approved';
  }
  return disposition === 'invalidated' ? 'invalidated' : 'escalated';
};

const refused = (reason: RecoveryRefusal): RecoveryJudgement => ({
  kind: 'refused',
  reason,
});

// An approved or escalated lineage needs a target that moved, or recovering it would only repeat its verdict; an
// invalidated one may be recovered over the very same target. A lineage that never had a consent channel (a passive
// auto-approval) holds no review consent to carry over, so a fresh review is the way forward.
export const judgeRecovery = (
  predecessor: RecoverableState,
  disposition: RecoverDisposition,
  target: RecoverTarget,
): RecoveryJudgement => {
  if (predecessor.status !== recoverableStatus(disposition) || predecessor.consentChannel === 'none') {
    return refused('lineage_not_recoverable');
  }
  const { identity, candidateTree } = predecessor.target;
  const moved =
    disposition === 'escalated'
      ? target.identity !== identity && target.candidateTree !== candidateTree
      : target.identity !== identity;
  return disposition !== 'invalidated' && !moved ? refused('recovery_scope_unchanged') : { kind: 'eligible' };
};

// A fresh reviewing lineage on the new target. It keeps the frozen review context (tier, lenses, escalation, agent,
// reviewer and consent channel) and drops everything that belonged to the predecessor's run: capture, acknowledgement
// token and invalidation reason. The correction budget follows the successor's own changed lines.
export const buildSuccessorRequest = ({
  predecessor,
  predecessorRevision,
  successorLineage,
  disposition,
  target,
  changedLines,
  correctionBudget,
  actor,
  reason,
  authorizationSha256,
  recoveredAt,
}: SuccessorInput): SuccessorRequest => ({
  lineage: successorLineage,
  status: 'reviewing',
  worktree: predecessor.worktree,
  target,
  tier: predecessor.tier,
  lenses: predecessor.lenses,
  ...(predecessor.lensesReason === undefined ? {} : { lensesReason: predecessor.lensesReason }),
  ...(predecessor.escalation === undefined ? {} : { escalation: predecessor.escalation }),
  ...(predecessor.reviewer === undefined ? {} : { reviewer: predecessor.reviewer }),
  correctionBudget,
  changedLines,
  ...(predecessor.agent === undefined ? {} : { agent: predecessor.agent }),
  consentChannel: predecessor.consentChannel,
  recovery: {
    predecessorLineage: predecessor.lineage,
    predecessorRevision,
    disposition,
    reason,
    actor,
    authorizationSha256,
    recoveredAt,
  },
});
