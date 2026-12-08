import type { RiskReasonView, StartRecord } from '#review-start/domain/start-result/start-record.model.ts';

export interface StartedWireInput {
  readonly action: 'created' | 'replayed' | 'closed';
  readonly record: StartRecord;
  readonly changedPaths: number;
  readonly reasons: ReadonlyArray<RiskReasonView>;
}

export interface DeclinedWireInput {
  readonly risk: 'medium' | 'high';
  readonly changedPaths: number;
  readonly changedLines: number;
}
