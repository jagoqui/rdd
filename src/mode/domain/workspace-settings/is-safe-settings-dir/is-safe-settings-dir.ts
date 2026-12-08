const ABSOLUTE = /^(?:[\\/]|[A-Za-z]:)/;
const SEPARATORS = /[\\/]/;
const PARENT_SEGMENT = '..';
const NUL = '\0';

export const isSafeSettingsDir = (dir: string): boolean =>
  dir !== '' && !ABSOLUTE.test(dir) && !dir.includes(NUL) && !dir.split(SEPARATORS).includes(PARENT_SEGMENT);
