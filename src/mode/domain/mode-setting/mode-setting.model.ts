export type ModeValue = 'on' | 'off';

export type LevelSetting = ModeValue | 'unset' | 'invalid';

export type CloneSetting = Exclude<LevelSetting, 'on'>;
