import { MAX_EDIT_DISTANCE } from '#review-capture/domain/diff/diff.constants.ts';
import { valueAt } from '#review-capture/domain/diff/value-at/value-at.ts';

const findTrace = (a: Int32Array, b: Int32Array): ReadonlyArray<Int32Array> | undefined => {
  const limit = Math.min(a.length + b.length, MAX_EDIT_DISTANCE);
  const offset = limit + 1;
  const furthest = new Int32Array(2 * limit + 3);
  const trace: Array<Int32Array> = [];
  for (let distance = 0; distance <= limit; distance += 1) {
    for (let diagonal = -distance; diagonal <= distance; diagonal += 2) {
      const before = valueAt(furthest, offset + diagonal - 1);
      const after = valueAt(furthest, offset + diagonal + 1);
      let x = diagonal === -distance || (diagonal !== distance && before < after) ? after : before + 1;
      let y = x - diagonal;
      while (x < a.length && y < b.length && a[x] === b[y]) {
        x += 1;
        y += 1;
      }
      furthest[offset + diagonal] = x;
      if (x >= a.length && y >= b.length) {
        return trace;
      }
    }
    trace.push(furthest.slice(offset - distance, offset + distance + 1));
  }
  return undefined;
};

const markBackwards = (
  trace: ReadonlyArray<Int32Array>,
  a: Int32Array,
  b: Int32Array,
  aChanged: Uint8Array,
  bChanged: Uint8Array,
): void => {
  let x = a.length;
  let y = b.length;
  for (const [index, previous] of [...trace].reverse().entries()) {
    const distance = trace.length - index;
    const slot = (diagonal: number): number => valueAt(previous, diagonal + distance - 1);
    const diagonal = x - y;
    const down = diagonal === -distance || (diagonal !== distance && slot(diagonal - 1) < slot(diagonal + 1));
    const previousDiagonal = down ? diagonal + 1 : diagonal - 1;
    x = slot(previousDiagonal);
    y = x - previousDiagonal;
    if (down) {
      bChanged[y] = 1;
    } else {
      aChanged[x] = 1;
    }
  }
};

export const markEditScript = (a: Int32Array, b: Int32Array, aChanged: Uint8Array, bChanged: Uint8Array): boolean => {
  const trace = findTrace(a, b);
  if (trace === undefined) {
    aChanged.fill(1);
    bChanged.fill(1);
    return false;
  }
  markBackwards(trace, a, b, aChanged, bChanged);
  return true;
};
