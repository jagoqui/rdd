import type { ModeCommandResult } from '#mode/application/mode-command/mode-command.model.ts';
import type { ModePorts } from '#mode/application/ports/mode-ports.port.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';
import type { ModeValue } from '#mode/domain/mode-setting/mode-setting.model.ts';

export const changeGlobalMode = async (
  ports: ModePorts,
  worktree: string,
  mode: ModeValue,
): Promise<ModeCommandResult> => {
  if (ports.global.isSetByEnvironment()) {
    return {
      outcome: 'refused',
      reason: 'global_mode_set_by_environment',
      status: await readModeStatus(ports, worktree),
    };
  }
  await ports.global.write(mode, ports.clock.now());
  return { outcome: 'applied', status: await readModeStatus(ports, worktree) };
};
