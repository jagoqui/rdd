import type { ChangeSides } from '#review-capture/domain/diff/diff.model.ts';
import { internLines } from '#review-capture/domain/diff/intern-lines/intern-lines.ts';
import { markEditScript } from '#review-capture/domain/diff/mark-edit-script/mark-edit-script.ts';
import { trimCommonEnds } from '#review-capture/domain/diff/trim-common-ends/trim-common-ends.ts';

export const findChanges = (oldLines: ReadonlyArray<string>, newLines: ReadonlyArray<string>): ChangeSides => {
  const { oldIds, newIds } = internLines(oldLines, newLines);
  const oldChanged = new Uint8Array(oldIds.length);
  const newChanged = new Uint8Array(newIds.length);
  const { prefix, suffix } = trimCommonEnds(oldIds, newIds);
  const oldEnd = oldIds.length - suffix;
  const newEnd = newIds.length - suffix;
  const oldMiddle = oldChanged.subarray(prefix, oldEnd);
  const newMiddle = newChanged.subarray(prefix, newEnd);
  let exact = true;
  if (oldEnd === prefix) {
    newMiddle.fill(1);
  } else if (newEnd === prefix) {
    oldMiddle.fill(1);
  } else {
    exact = markEditScript(oldIds.subarray(prefix, oldEnd), newIds.subarray(prefix, newEnd), oldMiddle, newMiddle);
  }
  return { oldSide: { ids: oldIds, changed: oldChanged }, newSide: { ids: newIds, changed: newChanged }, exact };
};
