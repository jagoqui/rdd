import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';
import type { RoleBinding } from '#review-capture/domain/role-binding/role-binding.model.ts';

export interface AdmitLensInput {
  readonly raw: string;
  readonly binding: RoleBinding;
  readonly manifestPaths: ReadonlyArray<string>;
  readonly changedLines: ChangedLineIndex;
  readonly isKnownPath?: (path: string) => boolean;
}
