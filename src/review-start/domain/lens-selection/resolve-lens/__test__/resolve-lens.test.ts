import { resolveLens } from '#review-start/domain/lens-selection/resolve-lens/resolve-lens.ts';

describe('resolveLens', () => {
  it.each(['risk', 'resilience', 'readability', 'reliability'])('resolves the known lens %s', (name) => {
    expect(resolveLens(name)).toBe(name);
  });

  it('trims surrounding whitespace before resolving', () => {
    expect(resolveLens('  risk\t')).toBe('risk');
  });

  it.each(['', 'review-risk', 'Risk', 'speed', 'toString', '__proto__'])('rejects %j', (name) => {
    expect(resolveLens(name)).toBeUndefined();
  });
});
