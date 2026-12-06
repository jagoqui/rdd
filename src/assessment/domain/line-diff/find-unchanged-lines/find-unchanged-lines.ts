import { findMiddleSnake } from '#assessment/domain/line-diff/find-middle-snake/find-middle-snake.ts';
import { MAX_DIFF_STEPS } from '#assessment/domain/line-diff/line-diff.constants.ts';
import type { DiffBudget, KeptLines, LineRange } from '#assessment/domain/line-diff/line-diff.model.ts';

interface Sides {
  readonly oldIds: Int32Array;
  readonly newIds: Int32Array;
  readonly kept: KeptLines;
  readonly budget: DiffBudget;
}

const markMatches = (sides: Sides, oldStart: number, newStart: number, count: number): void => {
  sides.kept.old.fill(1, oldStart, oldStart + count);
  sides.kept.new.fill(1, newStart, newStart + count);
};

const trimEnds = (sides: Sides, range: LineRange): LineRange => {
  const { oldIds, newIds } = sides;
  let { oldStart, oldEnd, newStart, newEnd } = range;
  while (oldStart < oldEnd && newStart < newEnd && oldIds[oldStart] === newIds[newStart]) {
    markMatches(sides, oldStart, newStart, 1);
    oldStart += 1;
    newStart += 1;
  }
  while (oldStart < oldEnd && newStart < newEnd && oldIds[oldEnd - 1] === newIds[newEnd - 1]) {
    markMatches(sides, oldEnd - 1, newEnd - 1, 1);
    oldEnd -= 1;
    newEnd -= 1;
  }
  return { oldStart, oldEnd, newStart, newEnd };
};

const markRange = (sides: Sides, range: LineRange): void => {
  const trimmed = trimEnds(sides, range);
  if (trimmed.oldStart === trimmed.oldEnd || trimmed.newStart === trimmed.newEnd) {
    return;
  }
  const snake = findMiddleSnake(sides.oldIds, sides.newIds, trimmed, sides.budget);
  if (snake === undefined) {
    return;
  }
  const oldBase = trimmed.oldStart;
  const newBase = trimmed.newStart;
  markMatches(sides, oldBase + snake.startOld, newBase + snake.startNew, snake.endOld - snake.startOld);
  markRange(sides, { ...trimmed, oldEnd: oldBase + snake.startOld, newEnd: newBase + snake.startNew });
  markRange(sides, { ...trimmed, oldStart: oldBase + snake.endOld, newStart: newBase + snake.endNew });
};

export const findUnchangedLines = (
  oldIds: Int32Array,
  newIds: Int32Array,
  maxSteps: number = MAX_DIFF_STEPS,
): KeptLines => {
  const kept: KeptLines = { old: new Uint8Array(oldIds.length), new: new Uint8Array(newIds.length) };
  markRange(
    { oldIds, newIds, kept, budget: { remaining: maxSteps } },
    { oldStart: 0, oldEnd: oldIds.length, newStart: 0, newEnd: newIds.length },
  );
  return kept;
};
