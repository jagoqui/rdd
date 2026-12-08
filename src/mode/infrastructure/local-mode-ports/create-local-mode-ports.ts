import type { ModePorts } from '#mode/application/ports/mode-ports.port.ts';
import { createLocalCloneModeStore } from '#mode/infrastructure/local-clone-mode-store/local-clone-mode-store.adapter.ts';
import { createLocalGlobalModeSettings } from '#mode/infrastructure/local-global-mode-settings/local-global-mode-settings.adapter.ts';
import type { LocalModePortsOptions } from '#mode/infrastructure/local-mode-ports/local-mode-ports.model.ts';
import { createLocalWorkspaceModeSettings } from '#mode/infrastructure/local-workspace-mode-settings/local-workspace-mode-settings.adapter.ts';

export const createLocalModePorts = ({
  fs,
  writer,
  env,
  homeDir,
  settingsDir,
  clock,
}: LocalModePortsOptions): ModePorts => ({
  global: createLocalGlobalModeSettings({ fs, env, homeDir }),
  workspace: createLocalWorkspaceModeSettings(settingsDir === undefined ? { fs } : { fs, settingsDir }),
  clone: createLocalCloneModeStore({ fs, writer }),
  clock,
});
