import type { ModePorts } from '#mode/application/ports/mode-ports.port.ts';
import { readCloneReading } from '#mode/application/read-clone-reading/read-clone-reading.ts';
import { settleLevelSetting } from '#mode/application/settle-level-setting/settle-level-setting.ts';
import type { RddModeStatus } from '#mode/domain/mode-status/mode-status.model.ts';
import { resolveModeStatus } from '#mode/domain/mode-status/resolve-mode-status/resolve-mode-status.ts';

export const readModeStatus = async (ports: ModePorts, worktree: string): Promise<RddModeStatus> => {
  const global = await settleLevelSetting(ports.global.read());
  if (global === 'off' || global === 'invalid') {
    return resolveModeStatus({ global, workspace: 'unset', clone: 'unset' });
  }
  const [workspace, clone] = await Promise.all([
    settleLevelSetting(ports.workspace.read(worktree)),
    readCloneReading(ports.clone, worktree),
  ]);
  return resolveModeStatus({ global, workspace, ...clone });
};
