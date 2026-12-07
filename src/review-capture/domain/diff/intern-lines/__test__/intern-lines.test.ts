import { internLines } from '#review-capture/domain/diff/intern-lines/intern-lines.ts';

describe('internLines', () => {
  it('gives equal lines the same id across both sides', () => {
    const { oldIds, newIds } = internLines(['a\n', 'b\n', 'a\n'], ['b\n', 'c\n']);

    expect([...oldIds]).toEqual([0, 1, 0]);
    expect([...newIds]).toEqual([1, 2]);
  });

  it('keeps a line without a newline apart from the same text with one', () => {
    const { oldIds, newIds } = internLines(['x'], ['x\n']);

    expect(oldIds[0]).not.toBe(newIds[0]);
  });

  it('handles empty sides', () => {
    const { oldIds, newIds } = internLines([], []);

    expect(oldIds).toHaveLength(0);
    expect(newIds).toHaveLength(0);
  });
});
