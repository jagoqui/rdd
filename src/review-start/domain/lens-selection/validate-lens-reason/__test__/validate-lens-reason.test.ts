import { validateLensReason } from '#review-start/domain/lens-selection/validate-lens-reason/validate-lens-reason.ts';

describe('validateLensReason', () => {
  it('accepts a short one-line reason', () => {
    expect(validateLensReason('touches auth and a config file')).toBe(true);
  });

  it('accepts exactly 500 UTF-8 bytes', () => {
    expect(validateLensReason('a'.repeat(500))).toBe(true);
  });

  it('rejects 501 UTF-8 bytes', () => {
    expect(validateLensReason('a'.repeat(501))).toBe(false);
  });

  it('counts bytes and not characters', () => {
    expect(validateLensReason('é'.repeat(250))).toBe(true);
    expect(validateLensReason('é'.repeat(251))).toBe(false);
    expect(validateLensReason('€'.repeat(166))).toBe(true);
    expect(validateLensReason('€'.repeat(167))).toBe(false);
  });

  it.each(['', '   ', '\t\n'])('rejects the blank reason %j', (reason) => {
    expect(validateLensReason(reason)).toBe(false);
  });

  it.each(['first\nsecond', 'first\r\nsecond', 'first\rsecond'])('rejects the multi-line reason %j', (reason) => {
    expect(validateLensReason(reason)).toBe(false);
  });
});
