import { valueAt } from '#review-capture/domain/diff/value-at/value-at.ts';

describe('valueAt', () => {
  it('reads the value at the index', () => {
    expect(valueAt(Int32Array.from([4, 5, 6]), 1)).toBe(5);
  });

  it('reads zero outside the array, like a zero-filled working array', () => {
    expect(valueAt(Int32Array.from([4]), 3)).toBe(0);
    expect(valueAt(Int32Array.from([4]), -1)).toBe(0);
  });
});
