import type { FileDiff } from '#review-capture/domain/diff/diff.model.ts';

interface ChangeBase {
  readonly path: string;
  readonly diff: FileDiff;
}

export interface AddedChange extends ChangeBase {
  readonly status: 'added';
  readonly newMode: string;
  readonly newId: string;
}

export interface DeletedChange extends ChangeBase {
  readonly status: 'deleted';
  readonly oldMode: string;
  readonly oldId: string;
}

export interface ModifiedChange extends ChangeBase {
  readonly status: 'modified';
  readonly oldMode: string;
  readonly newMode: string;
  readonly oldId: string;
  readonly newId: string;
}

export interface RenamedChange extends ChangeBase {
  readonly status: 'renamed';
  readonly oldPath: string;
  readonly similarity: number;
  readonly oldMode: string;
  readonly newMode: string;
  readonly oldId: string;
  readonly newId: string;
}

export type FileChange = AddedChange | DeletedChange | ModifiedChange | RenamedChange;
