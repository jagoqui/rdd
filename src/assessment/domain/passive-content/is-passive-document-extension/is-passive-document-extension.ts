import { extensionOf } from '#assessment/domain/passive-content/extension-of/extension-of.ts';
import { isOperationalMarkdownPath } from '#assessment/domain/passive-content/is-operational-markdown-path/is-operational-markdown-path.ts';
import { isPassiveImageExtension } from '#assessment/domain/passive-content/is-passive-image-extension/is-passive-image-extension.ts';
import {
  MARKDOWN_EXTENSION,
  PASSIVE_TEXT_EXTENSIONS,
} from '#assessment/domain/passive-content/passive-content.constants.ts';

export const isPassiveDocumentExtension = (path: string): boolean => {
  const extension = extensionOf(path);
  if (extension === MARKDOWN_EXTENSION) {
    return !isOperationalMarkdownPath(path);
  }
  return PASSIVE_TEXT_EXTENSIONS.has(extension) || isPassiveImageExtension(path);
};
