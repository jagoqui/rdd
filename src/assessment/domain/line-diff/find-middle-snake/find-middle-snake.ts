import { createFrontier } from '#assessment/domain/line-diff/create-frontier/create-frontier.ts';
import type { DiffBudget, Frontier, LineRange, MiddleSnake } from '#assessment/domain/line-diff/line-diff.model.ts';

interface SweepState {
  readonly oldIds: Int32Array;
  readonly newIds: Int32Array;
  readonly range: LineRange;
  readonly oldLength: number;
  readonly newLength: number;
  readonly delta: number;
  readonly forward: Frontier;
  readonly backward: Frontier;
  readonly budget: DiffBudget;
}

const forwardStep = (state: SweepState, distance: number, diagonal: number): MiddleSnake | undefined => {
  const { forward, backward, delta, oldLength, newLength, range } = state;
  const startOld =
    diagonal === -distance || (diagonal !== distance && forward.get(diagonal - 1) < forward.get(diagonal + 1))
      ? forward.get(diagonal + 1)
      : forward.get(diagonal - 1) + 1;
  let endOld = startOld;
  let endNew = startOld - diagonal;
  while (
    endOld < oldLength &&
    endNew < newLength &&
    state.oldIds[range.oldStart + endOld] === state.newIds[range.newStart + endNew]
  ) {
    endOld += 1;
    endNew += 1;
  }
  state.budget.remaining -= 1 + endOld - startOld;
  forward.set(diagonal, endOld);
  const overlaps =
    delta % 2 !== 0 &&
    Math.abs(delta - diagonal) <= distance - 1 &&
    endOld + backward.get(delta - diagonal) >= oldLength;
  return overlaps ? { startOld, startNew: startOld - diagonal, endOld, endNew } : undefined;
};

const backwardStep = (state: SweepState, distance: number, diagonal: number): MiddleSnake | undefined => {
  const { forward, backward, delta, oldLength, newLength, range } = state;
  const reachedOld =
    diagonal === -distance || (diagonal !== distance && backward.get(diagonal - 1) < backward.get(diagonal + 1))
      ? backward.get(diagonal + 1)
      : backward.get(diagonal - 1) + 1;
  let steppedOld = reachedOld;
  let steppedNew = reachedOld - diagonal;
  while (
    steppedOld < oldLength &&
    steppedNew < newLength &&
    state.oldIds[range.oldStart + oldLength - 1 - steppedOld] ===
      state.newIds[range.newStart + newLength - 1 - steppedNew]
  ) {
    steppedOld += 1;
    steppedNew += 1;
  }
  state.budget.remaining -= 1 + steppedOld - reachedOld;
  backward.set(diagonal, steppedOld);
  const overlaps =
    delta % 2 === 0 &&
    Math.abs(delta - diagonal) <= distance &&
    steppedOld + forward.get(delta - diagonal) >= oldLength;
  return overlaps
    ? {
        startOld: oldLength - steppedOld,
        startNew: newLength - steppedNew,
        endOld: oldLength - reachedOld,
        endNew: newLength - (reachedOld - diagonal),
      }
    : undefined;
};

const sweep = (state: SweepState, distance: number): MiddleSnake | undefined => {
  for (let diagonal = -distance; diagonal <= distance; diagonal += 2) {
    const found = forwardStep(state, distance, diagonal);
    if (found !== undefined) {
      return found;
    }
  }
  for (let diagonal = -distance; diagonal <= distance; diagonal += 2) {
    const found = backwardStep(state, distance, diagonal);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
};

export const findMiddleSnake = (
  oldIds: Int32Array,
  newIds: Int32Array,
  range: LineRange,
  budget: DiffBudget,
): MiddleSnake | undefined => {
  const oldLength = range.oldEnd - range.oldStart;
  const newLength = range.newEnd - range.newStart;
  const maxDistance = Math.ceil((oldLength + newLength) / 2);
  const state: SweepState = {
    oldIds,
    newIds,
    range,
    oldLength,
    newLength,
    delta: oldLength - newLength,
    forward: createFrontier(maxDistance),
    backward: createFrontier(maxDistance),
    budget,
  };
  for (let distance = 0; distance <= maxDistance && budget.remaining >= 0; distance += 1) {
    const found = sweep(state, distance);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
};
