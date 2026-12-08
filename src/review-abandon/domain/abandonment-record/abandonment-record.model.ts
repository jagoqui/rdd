import type { AbandonReason } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';

export interface AbandonmentRecord {
  readonly schema: 'rdd.review-abandoned-record/v1';
  readonly lineage: string;
  readonly reason: AbandonReason;
  readonly actor: string;
  readonly abandonedAt: string;
  readonly status: string;
  readonly targetIdentity: string;
}
