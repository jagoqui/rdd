import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';

export const buildChangedLineIndex = (changes: ReadonlyArray<FileChange>): ChangedLineIndex => {
  const live = new Map(changes.filter((change) => change.status !== 'deleted').map((change) => [change.path, change]));
  return {
    addedLines: (path) => live.get(path)?.diff.addedRanges,
    lineCount: (path) => live.get(path)?.diff.newLineCount,
    isDegraded: (path) => {
      const diff = live.get(path)?.diff;
      return diff !== undefined && (diff.binary || !diff.exact);
    },
  };
};
