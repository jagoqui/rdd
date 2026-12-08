import { createOverrideRecord } from '#mode/domain/clone-override/create-override-record/create-override-record.ts';
import { decodeOverrideRecord } from '#mode/domain/clone-override/decode-override-record/decode-override-record.ts';
import { encodeOverrideRecord } from '#mode/domain/clone-override/encode-override-record/encode-override-record.ts';
import { REVISION_B } from '#testing/mocks/override-record.mock.ts';

const RECORDED_AT = new Date('2026-12-06T10:20:30.456Z');
const first = createOverrideRecord({ generation: 1, mode: 'off' }, RECORDED_AT);
const second = createOverrideRecord({ generation: 2, previousRevision: first.revision, mode: 'inherit' }, RECORDED_AT);
const text = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);
const bytesOf = (value: string): Uint8Array => new TextEncoder().encode(value);
const firstText = text(encodeOverrideRecord(first));
const replaced = (pattern: RegExp, replacement: string): Uint8Array => bytesOf(firstText.replace(pattern, replacement));

describe('decodeOverrideRecord', () => {
  it('reads back the canonical bytes of a record at its own generation', () => {
    expect(decodeOverrideRecord(encodeOverrideRecord(first), 1)).toEqual(first);
    expect(decodeOverrideRecord(encodeOverrideRecord(second), 2)).toEqual(second);
  });

  it('rejects a record stored under another generation file', () => {
    expect(decodeOverrideRecord(encodeOverrideRecord(second), 3)).toBeUndefined();
  });

  it('rejects a record whose revision does not match its content', () => {
    expect(decodeOverrideRecord(replaced(/"mode":"off"/, '"mode":"inherit"'), 1)).toBeUndefined();
  });

  it.each([
    ['pretty-printed JSON', bytesOf(`${JSON.stringify(JSON.parse(firstText), null, 2)}\n`)],
    ['a missing trailing newline', bytesOf(firstText.trimEnd())],
    ['an unknown field', replaced(/^\{/, '{"extra":1,')],
    ['an empty previous revision', replaced(/"mode"/, '"previous_revision":"","mode"')],
  ])('rejects non-canonical bytes: %s', (_, bytes) => {
    expect(decodeOverrideRecord(bytes, 1)).toBeUndefined();
  });

  it.each([
    ['another schema', /"rdd.rdd-mode-override\/v1"/, '"rdd.rdd-mode-override/v2"'],
    ['a string generation', /"generation":1/, '"generation":"1"'],
    ['a fractional generation', /"generation":1/, '"generation":1.5'],
    ['generation zero', /"generation":1/, '"generation":0'],
    ['a generation past the limit', /"generation":1/, '"generation":1000000000'],
    ['a mode that turns RDD on', /"mode":"off"/, '"mode":"on"'],
    ['an unparsable timestamp', /"recorded_at":"[^"]*"/, '"recorded_at":"yesterday"'],
    ['a numeric timestamp', /"recorded_at":"[^"]*"/, '"recorded_at":5'],
    ['a numeric revision', /"revision":"[^"]*"/, '"revision":5'],
    ['a malformed previous revision', /"mode"/, '"previous_revision":"sha1:x","mode"'],
    ['a numeric previous revision', /"mode"/, '"previous_revision":5,"mode"'],
    ['a truncated document', /\}\n$/, ''],
  ])('rejects %s', (_, pattern, replacement) => {
    expect(decodeOverrideRecord(replaced(pattern, replacement), 1)).toBeUndefined();
  });

  it('accepts a well-formed previous revision only as part of a matching digest', () => {
    const forged = text(encodeOverrideRecord(second)).replace(first.revision, REVISION_B);

    expect(decodeOverrideRecord(bytesOf(forged), 2)).toBeUndefined();
  });
});
