import { hasOversizedLine } from '#assessment/domain/passive-content/has-oversized-line/has-oversized-line.ts';
import { isStaticMdxDocument } from '#assessment/domain/passive-content/is-static-mdx-document/is-static-mdx-document.ts';
import { startsWithKeyword } from '#assessment/domain/passive-content/starts-with-keyword/starts-with-keyword.ts';
import { stripMarkdownCodeSpans } from '#assessment/domain/passive-content/strip-markdown-code-spans/strip-markdown-code-spans.ts';
import { trimLeadingBlockComments } from '#assessment/domain/passive-content/trim-leading-block-comments/trim-leading-block-comments.ts';
import { trimWhitespace } from '#assessment/domain/passive-content/trim-whitespace/trim-whitespace.ts';

vi.mock('#assessment/domain/passive-content/has-oversized-line/has-oversized-line.ts');
vi.mock('#assessment/domain/passive-content/starts-with-keyword/starts-with-keyword.ts');
vi.mock('#assessment/domain/passive-content/strip-markdown-code-spans/strip-markdown-code-spans.ts');
vi.mock('#assessment/domain/passive-content/trim-leading-block-comments/trim-leading-block-comments.ts');
vi.mock('#assessment/domain/passive-content/trim-whitespace/trim-whitespace.ts');

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('isStaticMdxDocument', () => {
  beforeEach(() => {
    vi.mocked(hasOversizedLine).mockReturnValue(false);
    vi.mocked(trimWhitespace).mockImplementation((value) => value.trim());
    vi.mocked(stripMarkdownCodeSpans).mockImplementation((value) => value);
    vi.mocked(trimLeadingBlockComments).mockImplementation((value) => value);
    vi.mocked(startsWithKeyword).mockImplementation((value, keyword) => value.startsWith(keyword));
  });

  it('accepts prose and an empty document', () => {
    expect(isStaticMdxDocument(encode('# Chapter\n\nStatic prose.\r\n'))).toBe(true);
    expect(isStaticMdxDocument(new Uint8Array())).toBe(true);
  });

  it('refuses a document with a line past the scanner limit without reading it', () => {
    vi.mocked(hasOversizedLine).mockReturnValue(true);

    expect(isStaticMdxDocument(encode('# Chapter\n'))).toBe(false);
    expect(hasOversizedLine).toHaveBeenCalledOnce();
  });

  it.each([
    ['an import', 'import Widget from "./widget"\n'],
    ['an export', 'export const value = 1\n'],
    ['an expression opening', 'Current value: {value\n'],
    ['an expression closing', 'value}\n'],
    ['a component', 'Read <Widget /> next.\n'],
  ])('refuses %s', (_, text) => {
    expect(isStaticMdxDocument(encode(text))).toBe(false);
  });

  it('judges the prose left once code spans and leading comments are removed', () => {
    vi.mocked(stripMarkdownCodeSpans).mockReturnValue('stripped');
    vi.mocked(trimLeadingBlockComments).mockReturnValue('import Widget');

    expect(isStaticMdxDocument(encode('  Use `<W />` here  \n'))).toBe(false);
    expect(stripMarkdownCodeSpans).toHaveBeenCalledWith('Use `<W />` here');
    expect(trimLeadingBlockComments).toHaveBeenCalledWith('stripped');
  });

  it('drops a byte order mark from every line before judging it', () => {
    expect(isStaticMdxDocument(encode('﻿import Widget\n'))).toBe(false);
    expect(startsWithKeyword).toHaveBeenCalledWith('import Widget', 'import');
  });

  it.each(['```', '~~~'])('ignores runtime syntax inside a %s fence', (fence) => {
    expect(isStaticMdxDocument(encode(`${fence}tsx\nimport X from 'x'\n<X />\n${fence}\nProse.\n`))).toBe(true);
    expect(stripMarkdownCodeSpans).not.toHaveBeenCalledWith("import X from 'x'");
  });

  it('closes a fence only with its own marker', () => {
    expect(isStaticMdxDocument(encode('```\n~~~\nimport X\n```\n'))).toBe(true);
  });

  it('judges the lines that follow a closed fence', () => {
    expect(isStaticMdxDocument(encode('```\ncode\n```\nexport const a = 1\n'))).toBe(false);
  });

  it('accepts a fence that is never closed', () => {
    expect(isStaticMdxDocument(encode('```\nexport const a = 1\n'))).toBe(true);
  });
});
