import { MAX_COMMIT_ATTEMPTS } from '#review-capture/application/capture/capture.constants.ts';
import type { CommitResult, CommitStep } from '#review-capture/application/capture/capture.model.ts';
import type { CaptureRecordStore } from '#review-capture/application/ports/capture-record-store.port.ts';

export const commitCapture = async (
  store: CaptureRecordStore,
  lineage: string,
  step: CommitStep,
): Promise<CommitResult> => {
  for (let attempt = 0; attempt < MAX_COMMIT_ATTEMPTS; attempt += 1) {
    const record = await store.read(lineage);
    if (record === undefined) {
      return { kind: 'refused', reason: 'record_missing' };
    }
    const decision = step(record);
    if (decision.kind === 'refused') {
      return decision;
    }
    const outcome = await store.replace(lineage, record.revision, decision.update);
    if (outcome.kind === 'replaced') {
      return { kind: 'committed', record: outcome.record };
    }
    if (outcome.kind === 'missing') {
      return { kind: 'refused', reason: 'record_missing' };
    }
  }
  return { kind: 'refused', reason: 'capture_conflict' };
};
