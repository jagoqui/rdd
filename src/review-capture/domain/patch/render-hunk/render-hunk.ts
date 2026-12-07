import type { Hunk } from '#review-capture/domain/diff/diff.model.ts';
import { formatHunkHeader } from '#review-capture/domain/patch/format-hunk-header/format-hunk-header.ts';
import { NO_NEWLINE_MARKER } from '#review-capture/domain/patch/patch.constants.ts';

const renderLine = (marker: string, line: string): string =>
  line.endsWith('\n') ? `${marker}${line}` : `${marker}${line}\n${NO_NEWLINE_MARKER}\n`;

export const renderHunk = (hunk: Hunk): string =>
  [
    `${formatHunkHeader(hunk)}\n`,
    ...hunk.removed.map((line) => renderLine('-', line)),
    ...hunk.added.map((line) => renderLine('+', line)),
  ].join('');
