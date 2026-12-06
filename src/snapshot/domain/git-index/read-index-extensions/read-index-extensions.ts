import { EXTENSION_HEADER_BYTES, MANDATORY_EXTENSIONS } from '#snapshot/domain/git-index/git-index.constants.ts';
import type { IndexCursor } from '#snapshot/domain/git-index/git-index.model.ts';
import { indexTruncatedError } from '#snapshot/domain/git-index/index-truncated-error/index-truncated-error.ts';
import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';

const UPPERCASE_A = 0x41;
const UPPERCASE_Z = 0x5a;

// git index-format: an extension whose signature starts with an uppercase letter is optional.
const isOptional = (signature: string): boolean => {
  const first = signature.charCodeAt(0);
  return first >= UPPERCASE_A && first <= UPPERCASE_Z;
};

export const readIndexExtensions = (cursor: IndexCursor, start: number): Array<string> => {
  const ignored: Array<string> = [];
  let offset = start;
  while (offset + EXTENSION_HEADER_BYTES <= cursor.end) {
    const signature = String.fromCharCode(...cursor.data.subarray(offset, offset + 4));
    if (!isOptional(signature)) {
      const feature = MANDATORY_EXTENSIONS.get(signature) ?? 'index-extension';
      throw new RepositoryFeatureUnsupportedError(feature, { detail: signature });
    }
    ignored.push(signature);
    offset += EXTENSION_HEADER_BYTES + cursor.view.getUint32(offset + 4);
  }
  if (offset !== cursor.end) {
    throw indexTruncatedError();
  }
  return ignored;
};
