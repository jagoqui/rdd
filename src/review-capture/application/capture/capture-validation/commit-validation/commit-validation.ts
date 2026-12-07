import { MAX_COMMIT_ATTEMPTS } from '#review-capture/application/capture/capture.constants.ts';
import type {
  ValidationCommit,
  ValidationStep,
} from '#review-capture/application/capture/capture-validation/capture-validation.model.ts';
import type { CaptureRecordStore } from '#review-capture/application/ports/capture-record-store.port.ts';

export const commitValidation = async (
  store: CaptureRecordStore,
  lineage: string,
  step: ValidationStep,
): Promise<ValidationCommit> => {
  for (let attempt = 0; attempt < MAX_COMMIT_ATTEMPTS; attempt += 1) {
    const record = await store.read(lineage);
    if (record === undefined) {
      return { kind: 'refused', reason: 'record_missing' };
    }
    const decision = step(record);
    if (decision.kind === 'refused') {
      return decision;
    }
    if (decision.kind === 'unchanged') {
      return { kind: 'unchanged', record };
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
