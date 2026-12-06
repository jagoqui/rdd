import { compareByteArrays } from '#snapshot/domain/bytes/compare-byte-arrays/compare-byte-arrays.ts';

const encoder = new TextEncoder();

export const compareBytes = (left: string, right: string): number =>
  compareByteArrays(encoder.encode(left), encoder.encode(right));
