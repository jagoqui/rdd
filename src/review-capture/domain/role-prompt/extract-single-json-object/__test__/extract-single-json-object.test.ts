import fc from 'fast-check';
import { extractSingleJsonObject } from '#review-capture/domain/role-prompt/extract-single-json-object/extract-single-json-object.ts';
import { ROLE_RESULT_LIMIT_BYTES } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

describe('extractSingleJsonObject', () => {
  it('extracts a bare object', () => {
    expect(extractSingleJsonObject('{"a":1,"b":[true,null]}')).toEqual({
      kind: 'extracted',
      value: { a: 1, b: [true, null] },
    });
  });

  it('extracts the one object from a fenced block surrounded by prose', () => {
    const raw = 'Here is the result:\n```json\n{"a":{"b":"}"},"c":"\\"{"}\n```\nDone.';

    expect(extractSingleJsonObject(raw)).toEqual({ kind: 'extracted', value: { a: { b: '}' }, c: '"{' } });
  });

  it('ignores braces that do not form a JSON object', () => {
    expect(extractSingleJsonObject('use {braces} like this {"ok":true}')).toEqual({
      kind: 'extracted',
      value: { ok: true },
    });
  });

  it('never takes an array as the object', () => {
    expect(extractSingleJsonObject('[1,2]')).toEqual({ kind: 'rejected', reason: 'incomplete' });
  });

  it.each(['', '   ', 'no json here', '{"a":', '{"a":{"b":1}'])('reports %j as incomplete', (raw) => {
    expect(extractSingleJsonObject(raw)).toEqual({ kind: 'rejected', reason: 'incomplete' });
  });

  it('refuses several complete objects as ambiguous', () => {
    expect(extractSingleJsonObject('{"a":1} then {"b":2}')).toEqual({ kind: 'rejected', reason: 'ambiguous' });
  });

  it('refuses a payload over the native limit as oversized', () => {
    const raw = `{"a":"${'x'.repeat(ROLE_RESULT_LIMIT_BYTES)}"}`;

    expect(extractSingleJsonObject(raw)).toEqual({ kind: 'rejected', reason: 'oversized' });
  });

  it('never throws and answers extracted or rejected for any text', () => {
    fc.assert(
      fc.property(fc.string(), (raw) => {
        expect(['extracted', 'rejected']).toContain(extractSingleJsonObject(raw).kind);
      }),
    );
  });

  it('recovers any generated object embedded in prose', () => {
    fc.assert(
      fc.property(
        fc.dictionary(fc.string(), fc.jsonValue()),
        fc.constantFrom('', 'ok\n', '```json\n'),
        (value, prefix) => {
          const result = extractSingleJsonObject(`${prefix}${JSON.stringify(value)}\n`);

          expect(result.kind).toBe('extracted');
        },
      ),
    );
  });
});
