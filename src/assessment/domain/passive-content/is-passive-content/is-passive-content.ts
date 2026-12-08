import { isPassiveDocumentContent } from '#assessment/domain/passive-content/is-passive-document-content/is-passive-document-content.ts';

export const isPassiveContent = (input: {
  readonly path: string;
  readonly oldContent: Uint8Array | undefined;
  readonly newContent: Uint8Array | undefined;
}): boolean => {
  const present = [input.oldContent, input.newContent].filter((content) => content !== undefined);
  return present.length > 0 && present.every((content) => isPassiveDocumentContent(input.path, content));
};
