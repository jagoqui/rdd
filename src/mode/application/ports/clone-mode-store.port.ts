import type { CloneHead, OverrideRecord } from '#mode/domain/clone-override/clone-override.model.ts';

export interface CloneModeStore {
  readonly readHead: (worktree: string) => Promise<CloneHead>;
  readonly publish: (worktree: string, record: OverrideRecord) => Promise<boolean>;
}
