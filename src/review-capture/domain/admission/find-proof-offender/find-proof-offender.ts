import { parsePathReference } from '#review-capture/domain/admission/parse-path-reference/parse-path-reference.ts';
import { tokenizeReferences } from '#review-capture/domain/admission/tokenize-references/tokenize-references.ts';

export const findProofOffender = (
  proof: string,
  isKnownPath: (path: string) => boolean,
  resolveBasename: (name: string) => string | undefined,
): string | undefined => {
  for (const token of tokenizeReferences(proof)) {
    const reference = parsePathReference(token);
    if (reference.kind === 'malformed') {
      return token.value;
    }
    if (reference.kind === 'none' || isKnownPath(reference.path)) {
      continue;
    }
    const resolved = resolveBasename(reference.path);
    if (resolved === undefined || !isKnownPath(resolved)) {
      return token.value;
    }
  }
  return undefined;
};
