export interface BoundStatusRequest {
  readonly lineage: string;
  readonly revision?: string;
  readonly target?: string;
}
