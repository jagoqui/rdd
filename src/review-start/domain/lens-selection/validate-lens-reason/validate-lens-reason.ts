import { LENS_REASON_MAX_BYTES } from '#review-start/domain/lens-selection/lens-selection.constants.ts';

const LINE_BREAK = /[\r\n]/u;
const encoder = new TextEncoder();

export const validateLensReason = (reason: string): boolean =>
  reason.trim() !== '' && !LINE_BREAK.test(reason) && encoder.encode(reason).byteLength <= LENS_REASON_MAX_BYTES;
