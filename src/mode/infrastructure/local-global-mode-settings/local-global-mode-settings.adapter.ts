import { dirname, join } from 'node:path';

import type { GlobalModeSettings } from '#mode/application/ports/global-mode-settings.port.ts';
import { encodeGlobalState } from '#mode/domain/global-state/encode-global-state/encode-global-state.ts';
import { parseEnvMode } from '#mode/domain/global-state/parse-env-mode/parse-env-mode.ts';
import { parseGlobalState } from '#mode/domain/global-state/parse-global-state/parse-global-state.ts';
import {
  GLOBAL_STATE_DIR,
  GLOBAL_STATE_FILE,
  RDD_ENABLED_VARIABLE,
} from '#mode/infrastructure/local-global-mode-settings/local-global-mode-settings.constants.ts';
import type { LocalGlobalModeSettingsOptions } from '#mode/infrastructure/local-global-mode-settings/local-global-mode-settings.model.ts';

export const createLocalGlobalModeSettings = ({
  fs,
  env,
  homeDir,
}: LocalGlobalModeSettingsOptions): GlobalModeSettings => {
  const statePath = join(homeDir, GLOBAL_STATE_DIR, GLOBAL_STATE_FILE);
  const readEnvironment = () => parseEnvMode(env[RDD_ENABLED_VARIABLE]);
  return {
    read: async () => {
      const fromEnvironment = readEnvironment();
      return fromEnvironment === 'unset' ? parseGlobalState(await fs.readFileIfExists(statePath)) : fromEnvironment;
    },
    isSetByEnvironment: () => readEnvironment() !== 'unset',
    write: async (mode, recordedAt) => {
      const existing = await fs.readFileIfExists(statePath);
      await fs.mkdir(dirname(statePath));
      await fs.writeFileAtomic(statePath, encodeGlobalState(existing, mode, recordedAt));
    },
  };
};
