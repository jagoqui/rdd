import type { ReopenJudgement, ReopenSeal } from '#review-reopen-results/domain/plan-reopen/plan-reopen.model.ts';
import type { ReopenRequest } from '#review-reopen-results/domain/reopen-request/reopen-request.model.ts';
import type {
  ReopenableCapture,
  ReopenableState,
  ReopenedRole,
} from '#review-reopen-results/domain/reopenable-state/reopenable-state.model.ts';

const isUncorrected = ({ correction, validatorAttempts }: ReopenableCapture): boolean =>
  validatorAttempts.length === 0 &&
  (correction === undefined ||
    (correction.snapshot === undefined &&
      correction.actualLines === undefined &&
      correction.fixDeltaHash === undefined));

// Only a lineage whose results were never acted on may be reopened: no correction was applied to the frozen target.
const isEligible = (status: string, capture: ReopenableCapture): boolean =>
  isUncorrected(capture) &&
  (status === 'correction_required' ||
    (status === 'validating' && capture.fixFindingIds.length === 0 && capture.correction === undefined));

// The audit keeps hashes only: the admitted payload must never be written back into the record.
const toRef = ({ role, lens, order, subjectHash, artifactDigest, resultHash }: ReopenedRole): ReopenedRole => ({
  role,
  ...(lens === undefined ? {} : { lens }),
  order,
  subjectHash,
  artifactDigest,
  resultHash,
});

const byOrder = (left: { readonly order: number }, right: { readonly order: number }): number =>
  left.order - right.order;

export const judgeReopen = (state: ReopenableState, request: ReopenRequest): ReopenJudgement => {
  if (state.target.identity !== request.target) {
    return { kind: 'refused', reason: 'target_mismatch' };
  }
  const { capture, status } = state;
  if (capture === undefined || !isEligible(status, capture)) {
    return { kind: 'refused', reason: 'state_ineligible' };
  }
  const lensRoles = request.quarantineLenses.map((lens) =>
    capture.admittedRoles.find((admitted) => admitted.role === 'lens' && admitted.lens === lens),
  );
  const named = lensRoles.flatMap((role) => role ?? []);
  if (named.length !== lensRoles.length || request.quarantineLenses.some((lens) => !state.lenses.includes(lens))) {
    return { kind: 'refused', reason: 'lens_not_admitted' };
  }
  // The refuter judged the quarantined results, so it leaves with them; every admitted role shares one phase.
  const refuters = capture.admittedRoles.filter(({ role }) => role === 'refuter');
  return { kind: 'judged', removed: [...named, ...refuters].toSorted(byOrder).map(toRef) };
};

// The next record keeps the frozen target and lenses: only the quarantined results, the correction work and the phase move.
export const reopenedState = <S extends ReopenableState>(state: S, seal: ReopenSeal): S => {
  const { capture, resultReopens } = state;
  if (capture === undefined) {
    return state;
  }
  const { correction, ...kept } = capture;
  void correction;
  const removedKeys = new Set(seal.removed.map(({ role, lens, order }) => `${role}:${lens ?? ''}:${order}`));
  return {
    ...state,
    status: 'reviewing',
    capture: {
      ...kept,
      phaseEpoch: capture.phaseEpoch + 1,
      admittedRoles: capture.admittedRoles.filter(
        ({ role, lens, order }) => !removedKeys.has(`${role}:${lens ?? ''}:${order}`),
      ),
      fixFindingIds: [],
      validatorAttempts: [],
    },
    resultReopens: [...(resultReopens ?? []), seal],
  };
};
