import type { PathReference, ReferenceToken } from '#review-capture/domain/admission/admission.model.ts';
import { isCanonicalLogicalPath } from '#review-capture/domain/lens-result/is-canonical-logical-path/is-canonical-logical-path.ts';

const LEADING_PUNCTUATION = /^[([{<]+/;
const TRAILING_PUNCTUATION = /[)\]}>.,;!?]+$/;
const HOST_LITERAL = /^[0-9.]*$/;
const LINE_NUMBER = /^[0-9]+$/;
const ZERO_LINE = /^0+$/;
const NONE: PathReference = { kind: 'none' };

export const parsePathReference = ({ value: token, quoted }: ReferenceToken): PathReference => {
  const value = quoted ? token : token.replace(LEADING_PUNCTUATION, '').replace(TRAILING_PUNCTUATION, '');
  const separator = value.lastIndexOf(':');
  if (separator <= 0 || separator === value.length - 1) {
    return NONE;
  }
  const logicalPath = value.slice(0, separator);
  const line = value.slice(separator + 1);
  if (!logicalPath.includes('/') && HOST_LITERAL.test(logicalPath)) {
    return NONE;
  }
  if (!LINE_NUMBER.test(line) || ZERO_LINE.test(line) || logicalPath.includes('://')) {
    return NONE;
  }
  if (!(quoted || logicalPath.includes('/') || logicalPath.includes('.'))) {
    return NONE;
  }
  return isCanonicalLogicalPath(logicalPath) ? { kind: 'path', path: logicalPath } : { kind: 'malformed' };
};
