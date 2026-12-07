import { firstGroup } from '#review-capture/domain/diff/first-group/first-group.ts';

const side = (...changed: Array<number>): { ids: Int32Array; changed: Uint8Array } => ({
  ids: new Int32Array(changed.length),
  changed: Uint8Array.from(changed),
});

describe('firstGroup', () => {
  it('spans the leading changed lines', () => {
    expect(firstGroup(side(1, 1, 0, 1))).toEqual({ start: 0, end: 2 });
  });

  it('is empty when the first line is unchanged', () => {
    expect(firstGroup(side(0, 1))).toEqual({ start: 0, end: 0 });
  });

  it('is empty for an empty side', () => {
    expect(firstGroup(side())).toEqual({ start: 0, end: 0 });
  });
});
