import {
  LINEAGE_WIRE_PATTERN,
  MAX_LINEAGE_WIRE_LENGTH,
} from '#review-start/domain/start-result/start-result.constants.ts';

export const toLineageField = (lineage: string | undefined): { readonly lineage_id?: string } =>
  lineage !== undefined && lineage.length <= MAX_LINEAGE_WIRE_LENGTH && LINEAGE_WIRE_PATTERN.test(lineage)
    ? { lineage_id: lineage }
    : {};
