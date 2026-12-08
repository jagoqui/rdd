import { BINARY_PROBE_BYTES } from '#review-capture/domain/diff/diff.constants.ts';

export const isBinaryContent = (bytes: Uint8Array): boolean => bytes.subarray(0, BINARY_PROBE_BYTES).includes(0);
