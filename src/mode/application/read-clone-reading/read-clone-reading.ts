import type { CloneModeStore } from '#mode/application/ports/clone-mode-store.port.ts';
import type { CloneReading } from '#mode/domain/clone-override/clone-override.model.ts';
import { cloneSettingOf } from '#mode/domain/clone-override/clone-setting-of/clone-setting-of.ts';

export const readCloneReading = async (store: CloneModeStore, worktree: string): Promise<CloneReading> => {
  try {
    return cloneSettingOf(await store.readHead(worktree));
  } catch {
    return { clone: 'invalid' };
  }
};
