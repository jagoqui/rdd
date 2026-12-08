import { DEV_NULL } from '#review-capture/domain/patch/patch.constants.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';
import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';
import { renderHunk } from '#review-capture/domain/patch/render-hunk/render-hunk.ts';

const absentId = (id: string): string => '0'.repeat(id.length);

const modeChange = (oldMode: string, newMode: string): ReadonlyArray<string> =>
  oldMode === newMode ? [] : [`old mode ${oldMode}`, `new mode ${newMode}`];

const indexLine = (oldId: string, newId: string, mode: string | undefined): ReadonlyArray<string> => {
  if (oldId === newId) {
    return [];
  }
  return [mode === undefined ? `index ${oldId}..${newId}` : `index ${oldId}..${newId} ${mode}`];
};

const oldPathOf = (change: FileChange): string => (change.status === 'renamed' ? change.oldPath : change.path);

const detailLines = (change: FileChange): ReadonlyArray<string> => {
  switch (change.status) {
    case 'added':
      return [`new file mode ${change.newMode}`, ...indexLine(absentId(change.newId), change.newId, undefined)];
    case 'deleted':
      return [`deleted file mode ${change.oldMode}`, ...indexLine(change.oldId, absentId(change.oldId), undefined)];
    case 'modified':
      return [
        ...modeChange(change.oldMode, change.newMode),
        ...indexLine(change.oldId, change.newId, change.oldMode === change.newMode ? change.newMode : undefined),
      ];
    case 'renamed':
      return [
        ...modeChange(change.oldMode, change.newMode),
        `similarity index ${change.similarity}%`,
        `rename from ${quotePath(change.oldPath)}`,
        `rename to ${quotePath(change.path)}`,
        ...indexLine(change.oldId, change.newId, change.oldMode === change.newMode ? change.newMode : undefined),
      ];
  }
};

const hasContentChange = (change: FileChange): boolean => {
  switch (change.status) {
    case 'added':
    case 'deleted':
      return true;
    case 'modified':
    case 'renamed':
      return change.oldId !== change.newId;
  }
};

const bodyOf = (change: FileChange, oldLabel: string, newLabel: string): string => {
  if (!hasContentChange(change)) {
    return '';
  }
  if (change.diff.binary) {
    return `Binary files ${oldLabel} and ${newLabel} differ\n`;
  }
  if (change.diff.hunks.length === 0) {
    return '';
  }
  const tab = (label: string): string => (label.includes(' ') ? '\t' : '');
  return `--- ${oldLabel}${tab(oldLabel)}\n+++ ${newLabel}${tab(newLabel)}\n${change.diff.hunks.map((hunk) => renderHunk(hunk)).join('')}`;
};

export const renderFilePatch = (change: FileChange): string => {
  const oldName = quotePath(`a/${oldPathOf(change)}`);
  const newName = quotePath(`b/${change.path}`);
  const oldLabel = change.status === 'added' ? DEV_NULL : oldName;
  const newLabel = change.status === 'deleted' ? DEV_NULL : newName;
  const header = [`diff --git ${oldName} ${newName}`, ...detailLines(change)].join('\n');
  return `${header}\n${bodyOf(change, oldLabel, newLabel)}`;
};
