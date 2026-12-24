import {
  LINEAGE_ID,
  MAX_LINEAGE_BYTES,
  MAX_TEXT_BYTES,
} from '#review-reclaim/domain/reclaim-request/reclaim-request.constants.ts';
import type {
  ParsedReclaimRequest,
  RawReclaimRequest,
  ReclaimField,
} from '#review-reclaim/domain/reclaim-request/reclaim-request.model.ts';

const invalid = (field: ReclaimField): ParsedReclaimRequest => ({ kind: 'invalid', field });

const isOneLineText = (value: string | undefined): value is string =>
  value !== undefined &&
  value.trim().length > 0 &&
  !/[\r\n]/u.test(value) &&
  Buffer.byteLength(value.trim()) <= MAX_TEXT_BYTES;

// The reference takes a free-form reason, so only blank, multi-line and oversized text are refused.
export const parseReclaimRequest = ({ lineage, reason, actor }: RawReclaimRequest): ParsedReclaimRequest => {
  if (lineage === undefined || lineage.length > MAX_LINEAGE_BYTES || !LINEAGE_ID.test(lineage)) {
    return invalid('lineage');
  }
  if (!isOneLineText(reason)) {
    return invalid('reason');
  }
  if (!isOneLineText(actor)) {
    return invalid('actor');
  }
  return { kind: 'valid', request: { lineage, reason: reason.trim(), actor: actor.trim() } };
};
