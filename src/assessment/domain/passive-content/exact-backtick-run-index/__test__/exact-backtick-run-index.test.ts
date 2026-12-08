import { escapedBacktick } from '#assessment/domain/passive-content/escaped-backtick/escaped-backtick.ts';
import { exactBacktickRunIndex } from '#assessment/domain/passive-content/exact-backtick-run-index/exact-backtick-run-index.ts';

vi.mock('#assessment/domain/passive-content/escaped-backtick/escaped-backtick.ts');

describe('exactBacktickRunIndex', () => {
  beforeEach(() => {
    vi.mocked(escapedBacktick).mockReturnValue(false);
  });

  it('finds a closing run of the same length', () => {
    expect(exactBacktickRunIndex('code` tail', '`')).toBe(4);
  });

  it('finds a double run closing a double marker', () => {
    expect(exactBacktickRunIndex('a`b`` c', '``')).toBe(3);
  });

  it('skips a longer run that contains the marker', () => {
    expect(exactBacktickRunIndex('x``` y` z', '`')).toBe(6);
  });

  it('skips a run followed by another backtick', () => {
    expect(exactBacktickRunIndex('x`` y', '`')).toBe(-1);
  });

  it('skips an escaped candidate and keeps looking', () => {
    vi.mocked(escapedBacktick).mockReturnValueOnce(true);

    expect(exactBacktickRunIndex('a` b` c', '`')).toBe(4);
    expect(escapedBacktick).toHaveBeenNthCalledWith(1, 'a` b` c', 1);
  });

  it('reports no closing run when the marker never appears', () => {
    expect(exactBacktickRunIndex('plain text', '`')).toBe(-1);
  });

  it('reports no closing run for an empty value', () => {
    expect(exactBacktickRunIndex('', '`')).toBe(-1);
  });
});
