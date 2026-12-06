import { RDD_MODE_KEY, RDD_MODE_RECORDED_AT_KEY } from '#mode/domain/global-state/global-state.constants.ts';
import { parseJsonObject } from '#mode/domain/json/parse-json-object/parse-json-object.ts';
import type { ModeValue } from '#mode/domain/mode-setting/mode-setting.model.ts';

const encoder = new TextEncoder();

export const encodeGlobalState = (existing: Uint8Array | undefined, mode: ModeValue, recordedAt: Date): Uint8Array => {
  const preserved = existing === undefined ? {} : (parseJsonObject(existing) ?? {});
  const state = { ...preserved, [RDD_MODE_KEY]: mode, [RDD_MODE_RECORDED_AT_KEY]: recordedAt.toISOString() };
  return encoder.encode(`${JSON.stringify(state, undefined, 2)}\n`);
};
