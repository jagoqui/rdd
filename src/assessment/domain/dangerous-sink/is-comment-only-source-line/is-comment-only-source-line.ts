import { commentSyntaxFor } from '#assessment/domain/dangerous-sink/comment-syntax-for/comment-syntax-for.ts';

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

export const isCommentOnlySourceLine = (path: string, line: string): boolean => {
  const trimmed = line.trim();
  switch (commentSyntaxFor(path)) {
    case 'hash':
      return trimmed.startsWith('#');
    case 'dash':
      return trimmed.startsWith('--');
    case 'slash':
      return isSlashCommentOnly(trimmed);
    default:
      return false;
  }
};
