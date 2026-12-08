import { baseNameOf } from '#assessment/domain/passive-content/base-name-of/base-name-of.ts';
import { isPassiveDocumentExtension } from '#assessment/domain/passive-content/is-passive-document-extension/is-passive-document-extension.ts';
import {
  CANDIDATE_EXCLUDED_FILE_NAMES,
  CANDIDATE_EXCLUDED_NAME_TOKENS,
  CANDIDATE_EXCLUDED_SEGMENTS,
  DOTENV_FILE_NAME,
  INTERNAL_ASSETS_PREFIX,
} from '#assessment/domain/passive-content/passive-content.constants.ts';
import { stemOf } from '#assessment/domain/passive-content/stem-of/stem-of.ts';

const NAME_SEPARATORS = /[-_. ]+/;

const isDotenvName = (name: string): boolean => name === DOTENV_FILE_NAME || name.startsWith(`${DOTENV_FILE_NAME}.`);

const hasOperationalNameToken = (name: string): boolean =>
  stemOf(name)
    .split(NAME_SEPARATORS)
    .some((token) => CANDIDATE_EXCLUDED_NAME_TOKENS.has(token));

export const isPassiveContentCandidatePath = (path: string): boolean => {
  if (!isPassiveDocumentExtension(path)) {
    return false;
  }
  const lower = path.toLowerCase();
  const name = baseNameOf(lower);
  return !(
    isDotenvName(name) ||
    lower.startsWith(INTERNAL_ASSETS_PREFIX) ||
    CANDIDATE_EXCLUDED_FILE_NAMES.has(name) ||
    hasOperationalNameToken(name) ||
    lower.split('/').some((segment) => CANDIDATE_EXCLUDED_SEGMENTS.has(segment))
  );
};
