import { encodeGlobalState } from '#mode/domain/global-state/encode-global-state/encode-global-state.ts';

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);
const decode = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);
const RECORDED_AT = new Date('2026-12-06T10:20:30.456Z');

describe('encodeGlobalState', () => {
  it('records the mode and when it was recorded in a new state file', () => {
    expect(decode(encodeGlobalState(undefined, 'off', RECORDED_AT))).toBe(
      '{\n  "rdd_mode": "off",\n  "rdd_mode_recorded_at": "2026-12-06T10:20:30.456Z"\n}\n',
    );
  });

  it('keeps the other fields of an existing state file and replaces the previous mode', () => {
    const existing = encode('{"theme":"dark","rdd_mode":"off","rdd_mode_recorded_at":"old"}');

    expect(JSON.parse(decode(encodeGlobalState(existing, 'on', RECORDED_AT)))).toEqual(
      JSON.parse('{"theme":"dark","rdd_mode":"on","rdd_mode_recorded_at":"2026-12-06T10:20:30.456Z"}'),
    );
  });

  it('replaces a state file that is not a JSON object so the switch can always be repaired', () => {
    expect(JSON.parse(decode(encodeGlobalState(encode('garbage'), 'on', RECORDED_AT)))).toEqual(
      JSON.parse('{"rdd_mode":"on","rdd_mode_recorded_at":"2026-12-06T10:20:30.456Z"}'),
    );
  });
});
