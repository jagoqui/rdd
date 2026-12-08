import type { Frontier } from '#assessment/domain/line-diff/line-diff.model.ts';

const INT32_BYTES = 4;
const MARGIN = 1;

export const createFrontier = (maxDistance: number): Frontier => {
  const offset = maxDistance + MARGIN;
  const view = new DataView(new ArrayBuffer((2 * offset + 1) * INT32_BYTES));
  const byteOffset = (diagonal: number): number => (diagonal + offset) * INT32_BYTES;
  return {
    get: (diagonal) => view.getInt32(byteOffset(diagonal)),
    set: (diagonal, reach) => view.setInt32(byteOffset(diagonal), reach),
  };
};
