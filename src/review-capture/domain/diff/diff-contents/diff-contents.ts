import { addedRanges } from '#review-capture/domain/diff/added-ranges/added-ranges.ts';
import { decodeText } from '#review-capture/domain/diff/decode-text/decode-text.ts';
import type { FileDiff } from '#review-capture/domain/diff/diff.model.ts';
import { diffLines } from '#review-capture/domain/diff/diff-lines/diff-lines.ts';
import { isBinaryContent } from '#review-capture/domain/diff/is-binary-content/is-binary-content.ts';
import { splitLines } from '#review-capture/domain/diff/split-lines/split-lines.ts';

const BINARY_DIFF: FileDiff = {
  binary: true,
  hunks: [],
  additions: 0,
  deletions: 0,
  newLineCount: 0,
  addedRanges: [],
  exact: true,
};

const readLines = (content: Uint8Array | undefined): ReadonlyArray<string> | undefined => {
  if (content === undefined) {
    return [];
  }
  const text = isBinaryContent(content) ? undefined : decodeText(content);
  return text === undefined ? undefined : splitLines(text);
};

const sumOf = (values: ReadonlyArray<number>): number => values.reduce((total, value) => total + value, 0);

export const diffContents = (oldContent: Uint8Array | undefined, newContent: Uint8Array | undefined): FileDiff => {
  const oldLines = readLines(oldContent);
  const newLines = oldLines === undefined ? undefined : readLines(newContent);
  if (oldLines === undefined || newLines === undefined) {
    return BINARY_DIFF;
  }
  const { hunks, exact } = diffLines(oldLines, newLines);
  return {
    binary: false,
    hunks,
    additions: sumOf(hunks.map(({ newCount }) => newCount)),
    deletions: sumOf(hunks.map(({ oldCount }) => oldCount)),
    newLineCount: newLines.length,
    addedRanges: addedRanges(hunks),
    exact,
  };
};
