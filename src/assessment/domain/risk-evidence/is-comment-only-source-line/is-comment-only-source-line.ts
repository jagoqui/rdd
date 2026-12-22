import { asciiLower } from '#assessment/domain/risk-evidence/ascii-lower/ascii-lower.ts';
import {
  BLOCK_CLOSE,
  BLOCK_CONTINUATION,
  BLOCK_OPEN,
  DASH_COMMENT_EXTENSIONS,
  DASH_MARKER,
  HASH_COMMENT_BASE_NAMES,
  HASH_COMMENT_BASE_PREFIXES,
  HASH_COMMENT_EXTENSIONS,
  HASH_MARKER,
  LINE_MARKER,
  REQUIREMENTS_PREFIX,
  REQUIREMENTS_SUFFIX,
  SLASH_COMMENT_EXTENSIONS,
} from '#assessment/domain/risk-evidence/is-comment-only-source-line/is-comment-only-source-line.constants.ts';
import type { CommentSyntax } from '#assessment/domain/risk-evidence/is-comment-only-source-line/is-comment-only-source-line.model.ts';
import { pathBaseName } from '#assessment/domain/risk-evidence/path-base-name/path-base-name.ts';
import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';

const isHashCommentName = (baseName: string): boolean =>
  HASH_COMMENT_BASE_NAMES.has(baseName) ||
  HASH_COMMENT_BASE_PREFIXES.some((prefix) => baseName.startsWith(prefix)) ||
  (baseName.startsWith(REQUIREMENTS_PREFIX) && baseName.endsWith(REQUIREMENTS_SUFFIX));

const commentSyntaxFor = (path: string): CommentSyntax | undefined => {
  const extension = asciiLower(pathExtension(path));
  if (isHashCommentName(asciiLower(pathBaseName(path))) || HASH_COMMENT_EXTENSIONS.has(extension)) {
    return 'hash';
  }
  if (DASH_COMMENT_EXTENSIONS.has(extension)) {
    return 'dash';
  }
  return SLASH_COMMENT_EXTENSIONS.has(extension) ? 'slash' : undefined;
};

const isSlashComment = (trimmed: string): boolean => {
  if (trimmed.startsWith(LINE_MARKER)) {
    return true;
  }
  if (trimmed.startsWith(BLOCK_OPEN)) {
    const closing = trimmed.indexOf(BLOCK_CLOSE, BLOCK_OPEN.length);
    return closing < 0 || trimmed.slice(closing + BLOCK_CLOSE.length).trim() === '';
  }
  if (trimmed.startsWith(BLOCK_CLOSE)) {
    return trimmed.slice(BLOCK_CLOSE.length).trim() === '';
  }
  return (
    trimmed === BLOCK_CONTINUATION ||
    trimmed.startsWith(`${BLOCK_CONTINUATION} `) ||
    trimmed.startsWith(`${BLOCK_CONTINUATION}\t`)
  );
};

const COMMENT_CHECKS: Readonly<Record<CommentSyntax, (trimmed: string) => boolean>> = {
  hash: (trimmed) => trimmed.startsWith(HASH_MARKER),
  dash: (trimmed) => trimmed.startsWith(DASH_MARKER),
  slash: isSlashComment,
};

export const isCommentOnlySourceLine = (path: string, line: string): boolean => {
  const syntax = commentSyntaxFor(path);
  return syntax === undefined ? false : COMMENT_CHECKS[syntax](line.trim());
};
