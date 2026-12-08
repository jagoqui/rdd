import { tokenizeReferences } from '#review-capture/domain/admission/tokenize-references/tokenize-references.ts';

describe('tokenizeReferences', () => {
  it('splits on whitespace', () => {
    expect(tokenizeReferences('diff:  internal/a.go:7\tnext\nline')).toEqual([
      { value: 'diff:', quoted: false },
      { value: 'internal/a.go:7', quoted: false },
      { value: 'next', quoted: false },
      { value: 'line', quoted: false },
    ]);
  });

  it.each(['"', "'", '`'])('keeps a %s quoted run, spaces included, as one quoted token', (quote) => {
    expect(tokenizeReferences(`reviewed ${quote}docs/naïve guide.md:9${quote} ok`)).toEqual([
      { value: 'reviewed', quoted: false },
      { value: 'docs/naïve guide.md:9', quoted: true },
      { value: 'ok', quoted: false },
    ]);
  });

  it('flushes the token in progress at an opening quote', () => {
    expect(tokenizeReferences('see`a.go:1`')).toEqual([
      { value: 'see', quoted: false },
      { value: 'a.go:1', quoted: true },
    ]);
  });

  it('drops an unclosed quote and keeps the text after it', () => {
    expect(tokenizeReferences('open "a.go:1 rest')).toEqual([
      { value: 'open', quoted: false },
      { value: 'a.go:1', quoted: false },
      { value: 'rest', quoted: false },
    ]);
  });

  it('drops an empty quoted run', () => {
    expect(tokenizeReferences('a "" b')).toEqual([
      { value: 'a', quoted: false },
      { value: 'b', quoted: false },
    ]);
  });

  it('returns nothing for blank input', () => {
    expect(tokenizeReferences('   ')).toEqual([]);
    expect(tokenizeReferences('')).toEqual([]);
  });
});
