export interface InvalidatedWire {
  readonly schema: 'rdd.review-invalidated/v1';
  readonly operation: 'review/invalidate';
  readonly lineage_id: string;
  readonly state: 'invalidated';
  readonly store_revision: string;
}
