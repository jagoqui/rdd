import { BINARY_PROBE_BYTES, NUL_BYTE } from '#assessment/domain/line-diff/line-diff.constants.ts';

export const isBinaryContent = (content: Uint8Array): boolean =>
  content.subarray(0, BINARY_PROBE_BYTES).includes(NUL_BYTE);
