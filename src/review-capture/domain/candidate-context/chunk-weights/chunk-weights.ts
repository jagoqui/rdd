import {
  CARRIAGE_RETURN_BYTE,
  NEWLINE_BYTE,
  SIMILARITY_CHUNK_BYTES,
} from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import { valueAt } from '#review-capture/domain/diff/value-at/value-at.ts';

const isCarriageReturnBeforeNewline = (bytes: Uint8Array, index: number, isText: boolean): boolean =>
  isText && valueAt(bytes, index) === CARRIAGE_RETURN_BYTE && valueAt(bytes, index + 1) === NEWLINE_BYTE;

export const chunkWeights = (bytes: Uint8Array, isText: boolean): Map<string, number> => {
  const weights = new Map<string, number>();
  let chunk = '';
  const flush = (): void => {
    weights.set(chunk, (weights.get(chunk) ?? 0) + chunk.length);
    chunk = '';
  };
  for (let index = 0; index < bytes.length; index += 1) {
    if (isCarriageReturnBeforeNewline(bytes, index, isText)) {
      continue;
    }
    const byte = valueAt(bytes, index);
    chunk += String.fromCharCode(byte);
    if (byte === NEWLINE_BYTE || chunk.length === SIMILARITY_CHUNK_BYTES) {
      flush();
    }
  }
  if (chunk.length > 0) {
    flush();
  }
  return weights;
};
