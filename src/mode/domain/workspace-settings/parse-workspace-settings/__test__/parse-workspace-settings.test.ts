import { parseWorkspaceSettings } from '#mode/domain/workspace-settings/parse-workspace-settings/parse-workspace-settings.ts';

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('parseWorkspaceSettings', () => {
  it('has no value when the settings file does not exist', () => {
    expect(parseWorkspaceSettings(undefined)).toBe('unset');
  });

  it.each([
    ['{"capabilities":{"rdd":{"enabled":true}}}', 'on'],
    ['{"capabilities":{"rdd":{"enabled":false}},"other":{"x":1}}', 'off'],
    ['{}', 'unset'],
    ['{"capabilities":{}}', 'unset'],
    ['{"capabilities":{"rdd":{}}}', 'unset'],
    ['{"capabilities":{"other":{"enabled":false}}}', 'unset'],
  ])('reads only capabilities.rdd.enabled: %s is %s', (text, expected) => {
    expect(parseWorkspaceSettings(encode(text))).toBe(expected);
  });

  it.each([
    ['a string', '{"capabilities":{"rdd":{"enabled":"true"}}}'],
    ['a number', '{"capabilities":{"rdd":{"enabled":1}}}'],
    ['null', '{"capabilities":{"rdd":{"enabled":null}}}'],
    ['a non-object rdd block', '{"capabilities":{"rdd":true}}'],
    ['a non-object capabilities block', '{"capabilities":[]}'],
    ['a non-object file', '[]'],
    ['malformed JSON', '{"capabilities":'],
  ])('counts %s as invalid, which is OFF', (_, text) => {
    expect(parseWorkspaceSettings(encode(text))).toBe('invalid');
  });

  it('ignores inherited keys', () => {
    expect(parseWorkspaceSettings(encode('{"capabilities":{"rdd":{"toString":1}}}'))).toBe('unset');
  });
});
