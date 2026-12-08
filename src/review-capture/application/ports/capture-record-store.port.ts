import type { CaptureRecord, CaptureUpdate } from '#review-capture/domain/capture-record/capture-record.model.ts';

export type CaptureReplaceOutcome =
  | { readonly kind: 'replaced'; readonly record: CaptureRecord }
  | { readonly kind: 'stale' }
  | { readonly kind: 'missing' };

export interface CaptureRecordStore {
  readonly read: (lineage: string) => Promise<CaptureRecord | undefined>;
  readonly replace: (
    lineage: string,
    expectedRevision: string,
    update: CaptureUpdate,
  ) => Promise<CaptureReplaceOutcome>;
}
