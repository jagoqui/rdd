import { isJsonObject } from '#mode/domain/json/is-json-object/is-json-object.ts';

describe('isJsonObject', () => {
  it('accepts plain objects only', () => {
    expect(isJsonObject({ a: 1 })).toBe(true);
    expect(isJsonObject({})).toBe(true);
  });

  it.each([null, [], 'text', 1, true, undefined])('rejects %o', (value) => {
    expect(isJsonObject(value)).toBe(false);
  });
});
