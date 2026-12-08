import { parseValidatorInspection } from '#review-capture/domain/validator/parse-validator-inspection/parse-validator-inspection.ts';
import { REASON_KEY, STATUS_KEY } from '#review-capture/domain/validator/validator.constants.ts';

describe('parseValidatorInspection', () => {
  it('treats an absent inspection as a completed one', () => {
    expect(parseValidatorInspection(undefined, 'original_criteria')).toEqual({
      kind: 'parsed',
      inspection: { unavailable: false },
    });
  });

  it('accepts a completed inspection', () => {
    expect(parseValidatorInspection({ [STATUS_KEY]: 'completed' }, 'original_criteria')).toEqual({
      kind: 'parsed',
      inspection: { unavailable: false },
    });
  });

  it('accepts an unavailable inspection that names its reason', () => {
    expect(
      parseValidatorInspection(
        { [STATUS_KEY]: 'unavailable', [REASON_KEY]: 'the evidence was cut' },
        'original_criteria',
      ),
    ).toEqual({ kind: 'parsed', inspection: { unavailable: true, reason: 'the evidence was cut' } });
  });

  it.each([undefined, '', '   ', 4])('refuses an unavailable inspection with the reason %j', (reason) => {
    expect(
      parseValidatorInspection({ [STATUS_KEY]: 'unavailable', [REASON_KEY]: reason }, 'original_criteria'),
    ).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
      detail: expect.stringContaining('original_criteria'),
    });
  });

  it.each(['done', 'Completed', 7, undefined])('refuses the status %j', (status) => {
    expect(parseValidatorInspection({ [STATUS_KEY]: status }, 'correction_regression')).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it.each([null, 'completed', [], 1])('refuses %j as not an object', (value) => {
    expect(parseValidatorInspection(value, 'x')).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('refuses an extra field', () => {
    expect(parseValidatorInspection({ [STATUS_KEY]: 'completed', note: 1 }, 'x')).toMatchObject({
      kind: 'rejected',
      reason: 'unknown_field',
    });
  });
});
