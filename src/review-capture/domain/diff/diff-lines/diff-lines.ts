import { buildHunks } from '#review-capture/domain/diff/build-hunks/build-hunks.ts';
import { compactChanges } from '#review-capture/domain/diff/compact-changes/compact-changes.ts';
import type { LineDiff } from '#review-capture/domain/diff/diff.model.ts';
import { findChanges } from '#review-capture/domain/diff/find-changes/find-changes.ts';

export const diffLines = (oldLines: ReadonlyArray<string>, newLines: ReadonlyArray<string>): LineDiff => {
  const { oldSide, newSide, exact } = findChanges(oldLines, newLines);
  compactChanges(oldSide, newSide);
  return { hunks: buildHunks(oldLines, newLines, oldSide.changed, newSide.changed), exact };
};
