import type { AbandonRequest } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';
import type { AbandonableState } from '#review-abandon/domain/abandonable-authority/abandonable-authority.model.ts';
import { ABANDONMENT_RECORD_SCHEMA } from '#review-abandon/domain/abandonment-record/abandonment-record.constants.ts';
import type { AbandonmentRecord } from '#review-abandon/domain/abandonment-record/abandonment-record.model.ts';

export const toAbandonmentRecord = (
  { lineage, status, target }: AbandonableState,
  { reason, actor }: Pick<AbandonRequest, 'reason' | 'actor'>,
  abandonedAt: string,
): AbandonmentRecord => ({
  schema: ABANDONMENT_RECORD_SCHEMA,
  lineage,
  reason,
  actor,
  abandonedAt,
  status,
  targetIdentity: target.identity,
});
