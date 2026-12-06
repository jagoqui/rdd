import { findUnchangedLines } from '#assessment/domain/line-diff/find-unchanged-lines/find-unchanged-lines.ts';
import { internLines } from '#assessment/domain/line-diff/intern-lines/intern-lines.ts';
import { isBinaryContent } from '#assessment/domain/line-diff/is-binary-content/is-binary-content.ts';
import { NEWLINE_BYTE } from '#assessment/domain/line-diff/line-diff.constants.ts';
import type { LineDiff } from '#assessment/domain/line-diff/line-diff.model.ts';
import { splitLines } from '#assessment/domain/line-diff/split-lines/split-lines.ts';

const NO_CONTENT = new Uint8Array();

const decodeLine = (line: Uint8Array): string => {
  const end = line.at(-1) === NEWLINE_BYTE ? line.length - 1 : line.length;
  return new TextDecoder().decode(line.subarray(0, end));
};

export const diffLines = (oldContent: Uint8Array | undefined, newContent: Uint8Array | undefined): LineDiff => {
  if (
    (oldContent !== undefined && isBinaryContent(oldContent)) ||
    (newContent !== undefined && isBinaryContent(newContent))
  ) {
    return { added: [], deleted: 0, binary: true };
  }
  const oldLines = splitLines(oldContent ?? NO_CONTENT);
  const newLines = splitLines(newContent ?? NO_CONTENT);
  const ids = internLines(oldLines, newLines);
  const kept = findUnchangedLines(ids.old, ids.new);
  return {
    added: newLines.filter((_line, index) => kept.new[index] === 0).map(decodeLine),
    deleted: kept.old.filter((flag) => flag === 0).length,
    binary: false,
  };
};
