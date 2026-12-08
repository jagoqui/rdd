import { parseGlobalState } from '#mode/domain/global-state/parse-global-state/parse-global-state.ts';

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('parseGlobalState', () => {
  it('has no value when the state file does not exist', () => {
    expect(parseGlobalState(undefined)).toBe('unset');
  });

  it.each([
    ['{"rdd_mode":"on","rdd_mode_recorded_at":"2026-12-06T00:00:00.000Z"}', 'on'],
    ['{"rdd_mode":" off "}', 'off'],
    ['{"other":1}', 'unset'],
    ['{"rdd_mode":null}', 'unset'],
    ['{"rdd_mode":""}', 'unset'],
    ['{"rdd_mode":"maybe"}', 'invalid'],
    ['{"rdd_mode":false}', 'invalid'],
    ['not json', 'invalid'],
  ])('reads %s as %s', (text, expected) => {
    expect(parseGlobalState(encode(text))).toBe(expected);
  });
});
