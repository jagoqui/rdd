import type { FreezeRequest } from '#snapshot/application/freeze-current-changes/freeze-current-changes.model.ts';

export interface FreezeFixDiffRequest extends FreezeRequest {
  readonly baseTree: string;
}
