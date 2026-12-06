import { escapedBacktick } from '#assessment/domain/passive-content/escaped-backtick/escaped-backtick.ts';
import { exactBacktickRunIndex } from '#assessment/domain/passive-content/exact-backtick-run-index/exact-backtick-run-index.ts';
import { stripMarkdownCodeSpans } from '#assessment/domain/passive-content/strip-markdown-code-spans/strip-markdown-code-spans.ts';
import { trimWhitespace } from '#assessment/domain/passive-content/trim-whitespace/trim-whitespace.ts';

vi.mock('#assessment/domain/passive-content/escaped-backtick/escaped-backtick.ts');
vi.mock('#assessment/domain/passive-content/exact-backtick-run-index/exact-backtick-run-index.ts');
vi.mock('#assessment/domain/passive-content/trim-whitespace/trim-whitespace.ts');

describe('stripMarkdownCodeSpans', () => {
  beforeEach(() => {
    vi.mocked(trimWhitespace).mockImplementation((value) => value.trim());
    vi.mocked(escapedBacktick).mockReturnValue(false);
    vi.mocked(exactBacktickRunIndex).mockReturnValue(-1);
  });

  it('keeps text without backticks', () => {
    expect(stripMarkdownCodeSpans('plain prose')).toBe('plain prose');
    expect(escapedBacktick).not.toHaveBeenCalled();
  });

  it('removes a span closed by a run of the same length', () => {
    vi.mocked(exactBacktickRunIndex).mockReturnValue(8);

    expect(stripMarkdownCodeSpans('Use `<Widget>` here')).toBe('Use  here');
    expect(exactBacktickRunIndex).toHaveBeenCalledWith('<Widget>` here', '`');
  });

  it('measures a multi-backtick marker and removes the span it closes', () => {
    vi.mocked(exactBacktickRunIndex).mockReturnValue(3);

    expect(stripMarkdownCodeSpans('A ``a`b`` Z')).toBe('A  Z');
    expect(exactBacktickRunIndex).toHaveBeenCalledWith('a`b`` Z', '``');
  });

  it('keeps an unclosed span visible', () => {
    expect(stripMarkdownCodeSpans('Use `<Widget /> here')).toBe('Use `<Widget /> here');
  });

  it('keeps an escaped opening backtick visible and continues after it', () => {
    vi.mocked(escapedBacktick).mockReturnValueOnce(true);

    expect(stripMarkdownCodeSpans('Use \\`<W />` here')).toBe('Use \\`<W />` here');
  });

  it('removes consecutive spans', () => {
    vi.mocked(exactBacktickRunIndex).mockReturnValue(1);

    expect(stripMarkdownCodeSpans('`a` and `b` end')).toBe('and  end');
  });

  it('trims the visible text', () => {
    vi.mocked(exactBacktickRunIndex).mockReturnValue(1);

    expect(stripMarkdownCodeSpans('  `a`  ')).toBe('');
    expect(trimWhitespace).toHaveBeenCalledOnce();
  });
});
