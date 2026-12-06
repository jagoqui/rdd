import type { OverrideRecord, UnsignedOverrideRecord } from '#mode/domain/clone-override/clone-override.model.ts';
import { overrideDigest } from '#mode/domain/clone-override/override-digest/override-digest.ts';

export const createOverrideRecord = (
  fields: Omit<UnsignedOverrideRecord, 'recordedAt'>,
  recordedAt: Date,
): OverrideRecord => {
  const unsigned = { ...fields, recordedAt: recordedAt.toISOString() };
  return { ...unsigned, revision: overrideDigest(unsigned) };
};
