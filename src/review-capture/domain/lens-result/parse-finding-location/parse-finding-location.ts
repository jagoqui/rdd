import { isCanonicalLogicalPath } from '#review-capture/domain/lens-result/is-canonical-logical-path/is-canonical-logical-path.ts';
import {
  MAX_LINE_NUMBER,
  POSITIVE_INTEGER_PATTERN,
  WINDOWS_DRIVE_PATTERN,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { LocationErrorReason, LocationOutcome } from '#review-capture/domain/lens-result/lens-result.model.ts';

const invalid = (reason: LocationErrorReason): LocationOutcome => ({ kind: 'invalid', reason });

const parseLine = (text: string): number | LocationErrorReason => {
  if (!POSITIVE_INTEGER_PATTERN.test(text)) {
    return 'line_not_integer';
  }
  const line = Number(text);
  if (line > MAX_LINE_NUMBER) {
    return 'line_overflows_integer';
  }
  return line === 0 ? 'line_not_positive' : line;
};

const parseLineSuffix = (suffix: string): { start: number; end: number } | LocationErrorReason => {
  const parts = suffix.split('-');
  if (parts.length > 2) {
    return 'line_not_integer';
  }
  const [startText = '', endText] = parts;
  if (suffix.startsWith('-')) {
    return 'line_not_positive';
  }
  const start = parseLine(startText);
  const end = endText === undefined ? start : parseLine(endText);
  if (typeof start === 'string') {
    return start;
  }
  if (typeof end === 'string') {
    return end;
  }
  return start > end ? 'range_not_ascending' : { start, end };
};

export const parseFindingLocation = (location: string): LocationOutcome => {
  const separator = location.lastIndexOf(':');
  if (separator <= 0 || separator === location.length - 1) {
    return invalid('expected_path_and_line');
  }
  const lines = parseLineSuffix(location.slice(separator + 1));
  if (typeof lines === 'string') {
    return invalid(lines);
  }
  const path = location.slice(0, separator);
  if (WINDOWS_DRIVE_PATTERN.test(path)) {
    return invalid('path_not_relative');
  }
  if (!isCanonicalLogicalPath(path) || !isCanonicalLogicalPath(path.replaceAll(':', '/'))) {
    return invalid('path_not_canonical');
  }
  return { kind: 'parsed', span: { path, startLine: lines.start, endLine: lines.end } };
};
