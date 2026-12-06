import type { StartRecord, StartRecordState } from '#review-start/domain/start-result/start-record.model.ts';

export type StartRecordRequest = StartRecordState;

export type StartRecordOutcome =
  | { readonly kind: 'created' | 'replayed'; readonly record: StartRecord }
  | { readonly kind: 'occupied'; readonly lineage: string };

export interface StartRecordStore {
  readonly lineageFor: (input: { readonly worktree: string; readonly targetIdentity: string }) => string;
  readonly createOrReplayStart: (request: StartRecordRequest) => Promise<StartRecordOutcome>;
  readonly read: (lineage: string) => Promise<StartRecord | undefined>;
}
