// The slice of a stored record an inspection needs: structural, so the scan adapter maps a decoded record into it.
export interface InspectedRecovery {
  readonly predecessorLineage: string;
  readonly predecessorRevision: string;
  readonly disposition: string;
}

export interface InspectedRecord {
  readonly lineage: string;
  readonly revision: string;
  readonly targetIdentity: string;
  readonly candidateTree: string;
  readonly recovery?: InspectedRecovery;
}

export interface EdgeInspection {
  readonly predecessor_lineage_id: string;
  readonly recorded_predecessor_revision: string;
  readonly observed_predecessor_revision: string;
  readonly successor_lineage_id: string;
  readonly successor_revision: string;
  readonly valid: boolean;
  readonly anomaly_classes: ReadonlyArray<never>;
  readonly problems: ReadonlyArray<string>;
}

export interface SanctionedExit {
  readonly successor_lineage_id: string;
  readonly operation: string;
}
