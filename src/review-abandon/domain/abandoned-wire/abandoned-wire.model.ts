import type { AbandonReason } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';

export interface AbandonedWire {
  readonly schema: 'rdd.review-abandoned/v1';
  readonly operation: 'review/abandon';
  readonly action: 'abandoned';
  readonly lineage_id: string;
  readonly reason: AbandonReason;
  readonly authority: 'discarded';
}
