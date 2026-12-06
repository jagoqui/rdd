import type { CloneChangeRefusal } from '#mode/domain/clone-override/clone-override.model.ts';
import type { RddModeStatus } from '#mode/domain/mode-status/mode-status.model.ts';

export type ModeChangeRefusal = CloneChangeRefusal | 'global_mode_set_by_environment';

export type ModeChangeAction = 'enable' | 'disable';

export type ModeCommand =
  | { readonly action: 'status' }
  | { readonly action: ModeChangeAction; readonly scope: 'global' }
  | { readonly action: ModeChangeAction; readonly scope: 'clone'; readonly expectedRevision?: string };

export type ModeCommandResult =
  | { readonly outcome: 'reported' | 'applied' | 'unchanged'; readonly status: RddModeStatus }
  | { readonly outcome: 'refused'; readonly reason: ModeChangeRefusal; readonly status: RddModeStatus };
