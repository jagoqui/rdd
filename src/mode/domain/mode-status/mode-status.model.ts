import type { CloneSetting, LevelSetting, ModeValue } from '#mode/domain/mode-setting/mode-setting.model.ts';
import type { RDD_MODE_STATUS_SCHEMA } from '#mode/domain/mode-status/mode-status.constants.ts';

export type ModeLevel = 'global' | 'workspace' | 'clone';

export type ModeSource = 'default' | ModeLevel;

export type ReportedLevelValue = '' | ModeValue;

export type ModeDecision =
  | { readonly effective: 'on'; readonly source: ModeSource }
  | { readonly effective: 'off'; readonly source: ModeLevel };

export interface ModeLevelsReport {
  readonly schema: typeof RDD_MODE_STATUS_SCHEMA;
  readonly global: ReportedLevelValue;
  readonly workspace: ReportedLevelValue;
  readonly clone: '' | 'off';
  readonly revision?: string;
}

export type RddModeStatus = ModeLevelsReport & ModeDecision;

export interface ModeLevels {
  readonly global: LevelSetting;
  readonly workspace: LevelSetting;
  readonly clone: CloneSetting;
  readonly revision?: string;
}
