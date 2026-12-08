import type { ModeChangeAction } from '#mode/application/mode-command/mode-command.model.ts';

export interface CloneModeChange {
  readonly action: ModeChangeAction;
  readonly expectedRevision?: string;
}
