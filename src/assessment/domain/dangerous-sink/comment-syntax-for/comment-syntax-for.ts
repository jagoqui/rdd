import {
  COMMENT_SYNTAX_BY_EXTENSION,
  ENV_FILE_PREFIX,
  HASH_COMMENT_FILE_NAMES,
  REQUIREMENTS_PREFIX,
  REQUIREMENTS_SUFFIX,
} from '#assessment/domain/dangerous-sink/comment-syntax-for/comment-syntax-for.constants.ts';
import type { CommentSyntax } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';
import { readBaseName } from '#assessment/domain/dangerous-sink/read-base-name/read-base-name.ts';
import { readFileExtension } from '#assessment/domain/dangerous-sink/read-file-extension/read-file-extension.ts';

const toAsciiLowerCase = (text: string): string => text.replaceAll(/[A-Z]/g, (letter) => letter.toLowerCase());

const isHashCommentFileName = (fileName: string): boolean =>
  HASH_COMMENT_FILE_NAMES.includes(fileName) ||
  fileName.startsWith(ENV_FILE_PREFIX) ||
  (fileName.startsWith(REQUIREMENTS_PREFIX) && fileName.endsWith(REQUIREMENTS_SUFFIX));

export const commentSyntaxFor = (path: string): CommentSyntax => {
  if (isHashCommentFileName(toAsciiLowerCase(readBaseName(path)))) {
    return 'hash';
  }
  return COMMENT_SYNTAX_BY_EXTENSION.get(toAsciiLowerCase(readFileExtension(path))) ?? 'unknown';
};
