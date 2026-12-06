export interface StatusBinding {
  readonly lineage: string;
  readonly revision: string;
  readonly targetEvidence: string;
  readonly agent?: string;
}

export interface AcknowledgementBinding {
  readonly lineage: string;
  readonly targetIdentity: string;
  readonly revision: string;
  readonly token: string;
}
