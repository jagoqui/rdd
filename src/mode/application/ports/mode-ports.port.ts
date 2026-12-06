import type { CloneModeStore } from '#mode/application/ports/clone-mode-store.port.ts';
import type { GlobalModeSettings } from '#mode/application/ports/global-mode-settings.port.ts';
import type { WorkspaceModeSettings } from '#mode/application/ports/workspace-mode-settings.port.ts';
import type { Clock } from '#shared/application/ports/clock.port.ts';

export interface ModePorts {
  readonly global: GlobalModeSettings;
  readonly workspace: WorkspaceModeSettings;
  readonly clone: CloneModeStore;
  readonly clock: Clock;
}
