export interface RetainedVerdictWire {
  readonly order: number;
  readonly subject_hash: string;
  readonly artifact_digest: string;
  readonly result_hash: string;
}

export interface RepairPlanWire {
  readonly anomaly_class: string;
  readonly lineage_id: string;
  readonly repository: string;
  readonly plan_digest: string;
  readonly authority_inventory_revision: string;
  readonly authorization_template: string;
  readonly retained_verdict: RetainedVerdictWire;
}

export interface RepairRecordWire {
  readonly status: 'committed';
  readonly lineage_id: string;
  readonly anomaly_class: string;
  readonly plan_digest: string;
  readonly authority_inventory_revision: string;
  readonly authorization_sha256: string;
  readonly quarantine_path: string;
  readonly retained_verdict: RetainedVerdictWire;
  readonly replayed: boolean;
}

export interface RepairedWire {
  readonly schema: string;
  readonly operation: string;
  readonly mode: 'preflight' | 'execute';
  readonly plan?: RepairPlanWire;
  readonly record?: RepairRecordWire;
}
