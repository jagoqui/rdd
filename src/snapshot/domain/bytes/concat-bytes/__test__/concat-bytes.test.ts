import { concatBytes } from '#snapshot/domain/bytes/concat-bytes/concat-bytes.ts';

describe('concatBytes', () => {
  it('joins the parts in order', () => {
    expect(concatBytes([new Uint8Array([1, 2]), new Uint8Array(), new Uint8Array([3])])).toEqual(
      new Uint8Array([1, 2, 3]),
    );
    expect(concatBytes([])).toEqual(new Uint8Array());
  });
});
