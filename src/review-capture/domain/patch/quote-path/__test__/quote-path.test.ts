import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';

describe('quotePath', () => {
  it('leaves plain paths and spaces alone, like git', () => {
    expect(quotePath('src/a b.ts')).toBe('src/a b.ts');
  });

  it('quotes control characters with their C escapes', () => {
    expect(quotePath('a\tb\nc')).toBe('"a\\tb\\nc"');
  });

  it('escapes the quote and the backslash', () => {
    expect(quotePath('a"b\\c')).toBe('"a\\"b\\\\c"');
  });

  it('writes other control bytes and DEL as three-digit octal', () => {
    expect(quotePath('a\u0001b\u007f')).toBe('"a\\001b\\177"');
  });

  it('writes non-ASCII characters as octal UTF-8 bytes', () => {
    expect(quotePath('ñ.ts')).toBe('"\\303\\261.ts"');
  });
});
