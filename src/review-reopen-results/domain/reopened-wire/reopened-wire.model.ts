export interface ReopenedRoleWire {
  readonly role: string;
  readonly lens?: string;
  readonly selected_order: number;
  readonly subject_hash: string;
  readonly artifact_digest: string;
  readonly result_hash: string;
}

export interface ReopenedWire {
  readonly schema: 'rdd.review-result-reopened/v1';
  readonly operation: 'review/reopen-results';
  readonly prepared: boolean;
  readonly plan?: {
    readonly required_maintainer_authorization: string;
    readonly removed: ReadonlyArray<ReopenedRoleWire>;
  };
  readonly record?: {
    readonly lineage_id: string;
    readonly previous_revision: string;
    readonly revision: string;
    readonly state: 'reviewing';
    readonly removed: ReadonlyArray<ReopenedRoleWire>;
    readonly replayed: boolean;
  };
}
