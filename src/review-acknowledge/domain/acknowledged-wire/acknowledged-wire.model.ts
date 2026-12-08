export interface AcknowledgedWire {
  readonly schema: 'rdd.review-acknowledged/v1';
  readonly operation: 'review/acknowledge-approved';
  readonly action: 'acknowledged';
  readonly lineage_id: string;
  readonly target_identity: string;
  readonly consumed_revision: string;
  readonly authority: 'burned';
}
