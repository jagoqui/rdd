import type { ReviewRecord } from '#review-state/domain/review-state/review-state.model.ts';

export const encodeRecord = (record: ReviewRecord): Uint8Array =>
  new TextEncoder().encode(`${JSON.stringify(record, null, 2)}\n`);
