import { baseNameOf } from '#assessment/domain/passive-content/base-name-of/base-name-of.ts';
import {
  INTERNAL_OPERATIONAL_SEGMENTS,
  OPERATIONAL_DIRECTORY_SEGMENTS,
  OPERATIONAL_MARKDOWN_FILE_NAMES,
  OPERATIONAL_NAME_TOKENS,
} from '#assessment/domain/passive-content/passive-content.constants.ts';
import { stemOf } from '#assessment/domain/passive-content/stem-of/stem-of.ts';

const NON_ALPHANUMERIC = /[^a-z0-9]+/;
const INTERNAL_ROOT = 'internal';

const asciiLowerCase = (value: string): string => value.replace(/[A-Z]/g, (letter) => letter.toLowerCase());

const isOperationalSegment = (segment: string, underInternalRoot: boolean): boolean =>
  OPERATIONAL_DIRECTORY_SEGMENTS.has(segment) ||
  (underInternalRoot && INTERNAL_OPERATIONAL_SEGMENTS.has(segment)) ||
  stemOf(segment)
    .split(NON_ALPHANUMERIC)
    .some((token) => OPERATIONAL_NAME_TOKENS.has(token));

export const isOperationalMarkdownPath = (path: string): boolean => {
  const lower = asciiLowerCase(path);
  if (OPERATIONAL_MARKDOWN_FILE_NAMES.has(baseNameOf(lower))) {
    return true;
  }
  const segments = lower.split('/');
  return segments.some((segment, index) => isOperationalSegment(segment, index === 1 && segments[0] === INTERNAL_ROOT));
};
