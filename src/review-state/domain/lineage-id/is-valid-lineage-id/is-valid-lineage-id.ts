import { LINEAGE_ID_PATTERN, MAX_LINEAGE_ID_BYTES } from '#review-state/domain/lineage-id/lineage-id.constants.ts';

export const isValidLineageId = (value: string): boolean =>
  Buffer.byteLength(value) <= MAX_LINEAGE_ID_BYTES && LINEAGE_ID_PATTERN.test(value);
