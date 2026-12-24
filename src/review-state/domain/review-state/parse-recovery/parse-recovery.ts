import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { oneOf } from '#review-state/domain/review-state/one-of/one-of.ts';
import { RECOVERY_DISPOSITIONS } from '#review-state/domain/review-state/review-state.constants.ts';
import type { RecoveryProvenance } from '#review-state/domain/review-state/review-state.model.ts';

export const parseRecovery = (value: unknown): RecoveryProvenance | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { predecessorLineage, predecessorRevision, reason, actor, authorizationSha256, recoveredAt } = value;
  const disposition = oneOf(RECOVERY_DISPOSITIONS, value['disposition']);
  const isValid =
    disposition !== undefined &&
    typeof predecessorLineage === 'string' &&
    typeof predecessorRevision === 'string' &&
    typeof reason === 'string' &&
    typeof actor === 'string' &&
    typeof authorizationSha256 === 'string' &&
    typeof recoveredAt === 'string';
  return isValid
    ? { predecessorLineage, predecessorRevision, disposition, reason, actor, authorizationSha256, recoveredAt }
    : undefined;
};
