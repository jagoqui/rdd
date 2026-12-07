import type { InvalidatableState } from '#review-invalidate/domain/is-pristine/is-pristine.model.ts';

// Pristine: still reviewing and no reviewer work was admitted or reported yet, so nothing is discarded.
export const isPristine = ({ status, capture }: InvalidatableState): boolean =>
  status === 'reviewing' &&
  (capture === undefined ||
    (capture.phaseEpoch === 0 &&
      capture.admittedRoles.length === 0 &&
      capture.fixFindingIds.length === 0 &&
      capture.correction === undefined &&
      capture.validatorAttempts.length === 0 &&
      capture.unachievable.length === 0));
