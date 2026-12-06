import type { LevelSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';
import { RDD_MODE_STATUS_SCHEMA } from '#mode/domain/mode-status/mode-status.constants.ts';
import type {
  ModeDecision,
  ModeLevels,
  RddModeStatus,
  ReportedLevelValue,
} from '#mode/domain/mode-status/mode-status.model.ts';

const countsAsOff = (setting: LevelSetting): boolean => setting === 'off' || setting === 'invalid';

const report = (setting: LevelSetting): ReportedLevelValue => {
  if (setting === 'unset') {
    return '';
  }
  return countsAsOff(setting) ? 'off' : 'on';
};

const decide = ({ global, workspace, clone }: ModeLevels): ModeDecision => {
  if (countsAsOff(global)) {
    return { effective: 'off', source: 'global' };
  }
  if (countsAsOff(clone)) {
    return { effective: 'off', source: 'clone' };
  }
  if (countsAsOff(workspace)) {
    return { effective: 'off', source: 'workspace' };
  }
  if (workspace === 'on') {
    return { effective: 'on', source: 'workspace' };
  }
  return { effective: 'on', source: global === 'on' ? 'global' : 'default' };
};

export const resolveModeStatus = (levels: ModeLevels): RddModeStatus => ({
  schema: RDD_MODE_STATUS_SCHEMA,
  global: report(levels.global),
  workspace: report(levels.workspace),
  clone: countsAsOff(levels.clone) ? 'off' : '',
  ...decide(levels),
  ...(levels.revision === undefined ? {} : { revision: levels.revision }),
});
