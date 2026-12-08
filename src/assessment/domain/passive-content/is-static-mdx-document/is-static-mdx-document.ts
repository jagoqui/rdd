import { hasOversizedLine } from '#assessment/domain/passive-content/has-oversized-line/has-oversized-line.ts';
import { startsWithKeyword } from '#assessment/domain/passive-content/starts-with-keyword/starts-with-keyword.ts';
import { stripMarkdownCodeSpans } from '#assessment/domain/passive-content/strip-markdown-code-spans/strip-markdown-code-spans.ts';
import { trimLeadingBlockComments } from '#assessment/domain/passive-content/trim-leading-block-comments/trim-leading-block-comments.ts';
import { trimWhitespace } from '#assessment/domain/passive-content/trim-whitespace/trim-whitespace.ts';

const BYTE_ORDER_MARK = '﻿';
const FENCE_MARKERS = ['```', '~~~'];
const RUNTIME_PUNCTUATION = /[{}<]/;
const DOCUMENT_DECODER = new TextDecoder('utf-8', { ignoreBOM: true });

const hasRuntimeSyntax = (prose: string): boolean =>
  startsWithKeyword(prose, 'import') || startsWithKeyword(prose, 'export') || RUNTIME_PUNCTUATION.test(prose);

const withoutByteOrderMark = (line: string): string =>
  line.startsWith(BYTE_ORDER_MARK) ? line.slice(BYTE_ORDER_MARK.length) : line;

export const isStaticMdxDocument = (content: Uint8Array): boolean => {
  if (hasOversizedLine(content)) {
    return false;
  }
  let fence: string | undefined;
  for (const line of DOCUMENT_DECODER.decode(content).split('\n')) {
    const trimmed = trimWhitespace(withoutByteOrderMark(line));
    if (fence !== undefined) {
      fence = trimmed.startsWith(fence) ? undefined : fence;
      continue;
    }
    fence = FENCE_MARKERS.find((marker) => trimmed.startsWith(marker));
    if (fence === undefined && hasRuntimeSyntax(trimLeadingBlockComments(stripMarkdownCodeSpans(trimmed)))) {
      return false;
    }
  }
  return true;
};
