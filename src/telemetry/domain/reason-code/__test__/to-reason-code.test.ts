import { toReasonCode } from '#telemetry/domain/reason-code/to-reason-code.ts';

describe('toReasonCode', () => {
  it('reads the typed reason of a stop or refusal', () => {
    expect(toReasonCode({ outcome: 'refused', reason: 'capture_binding_mismatch' })).toBe('capture_binding_mismatch');
  });

  it('falls back to the failure code when there is no reason', () => {
    expect(toReasonCode({ code: 'invalid_request', message: 'Free text.' })).toBe('invalid_request');
  });

  it('drops anything that is not shaped like a code, so text cannot leak', () => {
    expect(toReasonCode({ reason: 'The diff contains secret=abc123' })).toBeUndefined();
    expect(toReasonCode({ reason: 'x'.repeat(65) })).toBeUndefined();
    expect(toReasonCode({ reason: 42 })).toBeUndefined();
  });

  it('is undefined when the body has no code at all', () => {
    expect(toReasonCode({ ok: true })).toBeUndefined();
  });
});
