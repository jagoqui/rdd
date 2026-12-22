import { commentSyntaxFor } from '#assessment/domain/dangerous-sink/comment-syntax-for/comment-syntax-for.ts';
import type { CommentSyntax } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';

const isBlankAfter = (text: string, offset: number): boolean => text.slice(offset).trim() === '';

const isSlashCommentOnly = (trimmed: string): boolean => {
  if (trimmed.startsWith('//')) {
    return true;
  }
  if (trimmed.startsWith('/*')) {
    const closing = trimmed.indexOf('*/', 2);
    return closing < 0 || isBlankAfter(trimmed, closing + 2);
  }
  if (trimmed.startsWith('*/')) {
    return isBlankAfter(trimmed, 2);
  }
  return trimmed === '*' || trimmed.startsWith('* ') || trimmed.startsWith('*\t');
};

const COMMENT_CHECKS: Readonly<Record<CommentSyntax, (trimmed: string) => boolean>> = {
  hash: (trimmed) => trimmed.startsWith('#'),
  dash: (trimmed) => trimmed.startsWith('--'),
  slash: isSlashCommentOnly,
  unknown: () => false,
};

export const isCommentOnlySourceLine = (path: string, line: string): boolean => {
  return COMMENT_CHECKS[commentSyntaxFor(path)](line.trim());
};
