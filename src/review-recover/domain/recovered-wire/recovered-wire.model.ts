export interface RecoveredPlanWire {
  readonly predecessor_lineage: string;
  readonly predecessor_revision: string;
  readonly successor_lineage: string;
  readonly disposition: string;
  readonly repository: string;
  readonly target_identity: string;
  readonly authorization_template: string;
}

export interface RecoveredRecordWire {
  readonly status: 'recovered';
  readonly lineage_id: string;
  readonly state: string;
  readonly store_revision: string;
  readonly predecessor_lineage: string;
  readonly predecessor_revision: string;
  readonly disposition: string;
  readonly projection: 'workspace' | 'staged';
  readonly target_identity: string;
  readonly authorization_sha256: string;
  readonly recovered_at: string;
  readonly replayed: boolean;
}

export interface RecoveredWire {
  readonly schema: string;
  readonly operation: string;
  readonly mode: 'preflight' | 'execute';
  readonly plan?: RecoveredPlanWire;
  readonly record?: RecoveredRecordWire;
}

export interface RecoveredRecordSource {
  readonly lineage: string;
  readonly status: string;
  readonly revision: string;
  readonly target: { readonly identity: string; readonly projection?: 'staged' };
  readonly recovery: {
    readonly predecessorLineage: string;
    readonly predecessorRevision: string;
    readonly disposition: string;
    readonly authorizationSha256: string;
    readonly recoveredAt: string;
  };
}
