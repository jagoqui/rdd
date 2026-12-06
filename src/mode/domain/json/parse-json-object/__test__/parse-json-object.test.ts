import { parseJsonObject } from '#mode/domain/json/parse-json-object/parse-json-object.ts';

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('parseJsonObject', () => {
  it('parses a UTF-8 JSON object', () => {
    expect(parseJsonObject(encode('{"a":"é","b":[1]}'))).toEqual({ a: 'é', b: [1] });
  });

  it.each([
    ['malformed JSON', encode('{"a":')],
    ['a JSON array', encode('[1]')],
    ['a JSON scalar', encode('true')],
    ['invalid UTF-8', new Uint8Array([0x7b, 0xff, 0x7d])],
  ])('answers undefined for %s', (_, bytes) => {
    expect(parseJsonObject(bytes)).toBeUndefined();
  });
});
