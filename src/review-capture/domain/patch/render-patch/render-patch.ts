import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';
import { renderFilePatch } from '#review-capture/domain/patch/render-file-patch/render-file-patch.ts';

export const renderPatch = (changes: ReadonlyArray<FileChange>): string =>
  changes.map((change) => renderFilePatch(change)).join('');
