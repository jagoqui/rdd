import type { TrimmedEnds } from '#review-capture/domain/diff/diff.model.ts';

export const trimCommonEnds = (oldIds: Int32Array, newIds: Int32Array): TrimmedEnds => {
  const shortest = Math.min(oldIds.length, newIds.length);
  let prefix = 0;
  while (prefix < shortest && oldIds[prefix] === newIds[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (suffix < shortest - prefix && oldIds[oldIds.length - 1 - suffix] === newIds[newIds.length - 1 - suffix]) {
    suffix += 1;
  }
  return { prefix, suffix };
};
