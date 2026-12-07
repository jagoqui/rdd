import { comparePaths } from '#review-capture/domain/candidate-context/compare-paths/compare-paths.ts';

describe('comparePaths', () => {
  it('orders by bytes', () => {
    expect(comparePaths('a', 'b')).toBeLessThan(0);
    expect(comparePaths('b', 'a')).toBeGreaterThan(0);
    expect(comparePaths('a', 'a')).toBe(0);
  });

  it('puts a dot before a slash, like git tree order', () => {
    expect(comparePaths('a.txt', 'a/b')).toBeLessThan(0);
  });

  it('orders by UTF-8 bytes, not by UTF-16 code units', () => {
    expect(comparePaths('\u{1F600}', '￿')).toBeGreaterThan(0);
    expect(comparePaths('é', 'z')).toBeGreaterThan(0);
  });
});
