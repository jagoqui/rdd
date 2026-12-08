import { parseEnvMode } from '#mode/domain/global-state/parse-env-mode/parse-env-mode.ts';

describe('parseEnvMode', () => {
  it.each([
    [undefined, 'unset'],
    ['', 'unset'],
    ['  ', 'unset'],
    ['on', 'on'],
    ['TRUE', 'on'],
    [' 1 ', 'on'],
    ['off', 'off'],
    ['False', 'off'],
    ['0', 'off'],
    ['yes', 'invalid'],
    ['disabled', 'invalid'],
  ])('reads RDD_ENABLED=%o as %s', (raw, expected) => {
    expect(parseEnvMode(raw)).toBe(expected);
  });
});
