import { changeCloneMode } from '#mode/application/change-clone-mode/change-clone-mode.use-case.ts';
import { changeGlobalMode } from '#mode/application/change-global-mode/change-global-mode.use-case.ts';
import type { ModeCommand, ModeCommandResult } from '#mode/application/mode-command/mode-command.model.ts';
import type { ModePorts } from '#mode/application/ports/mode-ports.port.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';

export const runModeCommand = async (
  ports: ModePorts,
  worktree: string,
  command: ModeCommand,
): Promise<ModeCommandResult> => {
  if (command.action === 'status') {
    return { outcome: 'reported', status: await readModeStatus(ports, worktree) };
  }
  if (command.scope === 'global') {
    return changeGlobalMode(ports, worktree, command.action === 'enable' ? 'on' : 'off');
  }
  return changeCloneMode(ports, worktree, command);
};
