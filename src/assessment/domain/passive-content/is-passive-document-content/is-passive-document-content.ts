import { extensionOf } from '#assessment/domain/passive-content/extension-of/extension-of.ts';
import { hasInterpreterDirective } from '#assessment/domain/passive-content/has-interpreter-directive/has-interpreter-directive.ts';
import { hasPassiveImageSignature } from '#assessment/domain/passive-content/has-passive-image-signature/has-passive-image-signature.ts';
import { isPassiveImageExtension } from '#assessment/domain/passive-content/is-passive-image-extension/is-passive-image-extension.ts';
import { isStaticMdxDocument } from '#assessment/domain/passive-content/is-static-mdx-document/is-static-mdx-document.ts';
import { isValidUtf8 } from '#assessment/domain/passive-content/is-valid-utf8/is-valid-utf8.ts';
import { MDX_EXTENSION } from '#assessment/domain/passive-content/passive-content.constants.ts';

const NUL_BYTE = 0;

export const isPassiveDocumentContent = (path: string, content: Uint8Array): boolean => {
  if (isPassiveImageExtension(path)) {
    return hasPassiveImageSignature(content);
  }
  if (content.includes(NUL_BYTE) || !isValidUtf8(content) || hasInterpreterDirective(content)) {
    return false;
  }
  return extensionOf(path) !== MDX_EXTENSION || isStaticMdxDocument(content);
};
