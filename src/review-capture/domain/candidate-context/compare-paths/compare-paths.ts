import { valueAt } from '#review-capture/domain/diff/value-at/value-at.ts';

const encoder = new TextEncoder();

export const comparePaths = (left: string, right: string): number => {
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  const shared = Math.min(leftBytes.length, rightBytes.length);
  for (let index = 0; index < shared; index += 1) {
    const difference = valueAt(leftBytes, index) - valueAt(rightBytes, index);
    if (difference !== 0) {
      return difference;
    }
  }
  return leftBytes.length - rightBytes.length;
};
