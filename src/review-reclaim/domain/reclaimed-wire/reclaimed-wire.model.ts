export interface ReclaimedWire {
  readonly schema: 'rdd.review-reclaimed/v1';
  readonly operation: 'review/reclaim';
  readonly action: 'reclaimed';
  readonly lineage_id: string;
  readonly reason: string;
  readonly actor: string;
  readonly quarantine_path: string;
  readonly residue: ReadonlyArray<string>;
}
