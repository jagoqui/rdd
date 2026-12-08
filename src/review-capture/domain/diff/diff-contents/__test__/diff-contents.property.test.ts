import fc from 'fast-check';
import type { Hunk } from '#review-capture/domain/diff/diff.model.ts';
import { diffContents } from '#review-capture/domain/diff/diff-contents/diff-contents.ts';
import { splitLines } from '#review-capture/domain/diff/split-lines/split-lines.ts';

const encoder = new TextEncoder();

const applyHunks = (oldLines: ReadonlyArray<string>, hunks: ReadonlyArray<Hunk>): Array<string> => {
  const result: Array<string> = [];
  let cursor = 0;
  for (const hunk of hunks) {
    const firstRemoved = hunk.oldCount === 0 ? hunk.oldStart : hunk.oldStart - 1;
    result.push(...oldLines.slice(cursor, firstRemoved), ...hunk.added);
    cursor = firstRemoved + hunk.oldCount;
  }
  return [...result, ...oldLines.slice(cursor)];
};

const total = (hunks: ReadonlyArray<Hunk>, pick: (hunk: Hunk) => number): number =>
  hunks.reduce((sum, hunk) => sum + pick(hunk), 0);

const isWellFormed = (hunks: ReadonlyArray<Hunk>): boolean => {
  const ordered = hunks.every((hunk, index) => index === 0 || hunk.newStart > (hunks[index - 1]?.newStart ?? 0));
  const counted = hunks.every(
    (hunk) =>
      hunk.removed.length === hunk.oldCount && hunk.added.length === hunk.newCount && hunk.oldCount + hunk.newCount > 0,
  );
  return ordered && counted;
};

const oldCountOf = (hunk: Hunk): number => hunk.oldCount;
const newCountOf = (hunk: Hunk): number => hunk.newCount;

const lineText = fc.constantFrom('a', 'b', 'c', '', 'a\r', 'same');
const fileText = fc
  .tuple(fc.array(lineText, { maxLength: 14 }), fc.boolean())
  .map(([lines, trailingNewline]) => lines.join('\n') + (trailingNewline && lines.length > 0 ? '\n' : ''));

describe('diffContents properties', () => {
  it('applying the hunks to the old content yields the new content', () => {
    fc.assert(
      fc.property(fileText, fileText, (before, after) => {
        const { hunks } = diffContents(encoder.encode(before), encoder.encode(after));
        return applyHunks(splitLines(before), hunks).join('') === after;
      }),
      { numRuns: 400 },
    );
  });

  it('is deterministic', () => {
    fc.assert(
      fc.property(fileText, fileText, (before, after) => {
        const first = diffContents(encoder.encode(before), encoder.encode(after));
        const second = diffContents(encoder.encode(before), encoder.encode(after));
        return JSON.stringify(first) === JSON.stringify(second);
      }),
    );
  });

  it('reports nothing for identical content and counts what it reports', () => {
    fc.assert(
      fc.property(fileText, fileText, (before, after) => {
        const diff = diffContents(encoder.encode(before), encoder.encode(after));
        return (
          (before !== after || diff.hunks.length === 0) &&
          total(diff.hunks, oldCountOf) === diff.deletions &&
          total(diff.hunks, newCountOf) === diff.additions &&
          diff.newLineCount === splitLines(after).length
        );
      }),
    );
  });

  it('keeps hunks ordered and apart, with zero context', () => {
    fc.assert(
      fc.property(fileText, fileText, (before, after) =>
        isWellFormed(diffContents(encoder.encode(before), encoder.encode(after)).hunks),
      ),
    );
  });
});
