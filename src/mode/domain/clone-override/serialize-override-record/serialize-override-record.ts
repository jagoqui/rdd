import { OVERRIDE_KEYS, OVERRIDE_SCHEMA } from '#mode/domain/clone-override/clone-override.constants.ts';
import type { OverrideRecord } from '#mode/domain/clone-override/clone-override.model.ts';

export const serializeOverrideRecord = (record: OverrideRecord): string => {
  const previous: Array<[string, string]> =
    record.previousRevision === undefined ? [] : [[OVERRIDE_KEYS.previousRevision, record.previousRevision]];
  const entries: Array<[string, string | number]> = [
    [OVERRIDE_KEYS.schema, OVERRIDE_SCHEMA],
    [OVERRIDE_KEYS.generation, record.generation],
    ...previous,
    [OVERRIDE_KEYS.mode, record.mode],
    [OVERRIDE_KEYS.recordedAt, record.recordedAt],
    [OVERRIDE_KEYS.revision, record.revision],
  ];
  return JSON.stringify(Object.fromEntries(entries));
};
