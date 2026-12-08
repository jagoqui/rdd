import type { Hunk } from '#review-capture/domain/diff/diff.model.ts';

export const buildHunks = (
  oldLines: ReadonlyArray<string>,
  newLines: ReadonlyArray<string>,
  oldChanged: Uint8Array,
  newChanged: Uint8Array,
): ReadonlyArray<Hunk> => {
  const hunks: Array<Hunk> = [];
  let i = 0;
  let j = 0;
  while (i < oldLines.length || j < newLines.length) {
    if (oldChanged[i] !== 1 && newChanged[j] !== 1) {
      i += 1;
      j += 1;
      continue;
    }
    const oldFrom = i;
    const newFrom = j;
    while (oldChanged[i] === 1) {
      i += 1;
    }
    while (newChanged[j] === 1) {
      j += 1;
    }
    hunks.push({
      oldStart: i > oldFrom ? oldFrom + 1 : oldFrom,
      oldCount: i - oldFrom,
      newStart: j > newFrom ? newFrom + 1 : newFrom,
      newCount: j - newFrom,
      removed: oldLines.slice(oldFrom, i),
      added: newLines.slice(newFrom, j),
    });
  }
  return hunks;
};
