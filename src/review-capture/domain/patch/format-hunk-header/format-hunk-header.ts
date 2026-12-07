import type { Hunk } from '#review-capture/domain/diff/diff.model.ts';

const formatRange = (start: number, count: number): string => (count === 1 ? `${start}` : `${start},${count}`);

export const formatHunkHeader = ({ oldStart, oldCount, newStart, newCount }: Hunk): string =>
  `@@ -${formatRange(oldStart, oldCount)} +${formatRange(newStart, newCount)} @@`;
