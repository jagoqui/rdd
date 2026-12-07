import {
  CORRECTION_TARGET,
  createValidatorRequest,
  createValidatorResult,
  REQUEST_HASH,
} from '#review-capture/domain/validator/__test__/validator.fixture.ts';
import { parseValidatorCheck } from '#review-capture/domain/validator/parse-validator-check/parse-validator-check.ts';
import { parseValidatorFollowUp } from '#review-capture/domain/validator/parse-validator-follow-up/parse-validator-follow-up.ts';
import { parseValidatorResult } from '#review-capture/domain/validator/parse-validator-result/parse-validator-result.ts';
import {
  CORRECTION_REGRESSION_KEY,
  CORRECTION_TARGET_IDENTITY_KEY,
  FOLLOW_UPS_KEY,
  ORIGINAL_CRITERIA_KEY,
  TARGETED_VALIDATION_REQUEST_HASH_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';
import type { ValidatorCheck } from '#review-capture/domain/validator/validator.model.ts';

vi.mock('#review-capture/domain/validator/parse-validator-check/parse-validator-check.ts');
vi.mock('#review-capture/domain/validator/parse-validator-follow-up/parse-validator-follow-up.ts');

const request = createValidatorRequest();
const check = (overrides: Partial<ValidatorCheck> = {}): ValidatorCheck => ({
  passed: true,
  evidence: ['e'],
  regressions: [],
  inspection: { unavailable: false },
  ...overrides,
});
const followUp = { observation: 'o', proofRefs: ['p'] };

beforeEach(() => {
  vi.mocked(parseValidatorCheck).mockReturnValue({ kind: 'parsed', check: check() });
  vi.mocked(parseValidatorFollowUp).mockReturnValue({ kind: 'parsed', followUp });
});

describe('parseValidatorResult', () => {
  it('parses both checks and the follow-ups of a result bound to the request', () => {
    const parsed = parseValidatorResult(createValidatorResult({ [FOLLOW_UPS_KEY]: [{ f: 1 }, { f: 2 }] }), request);

    expect(parseValidatorCheck).toHaveBeenCalledWith(expect.anything(), 'original_criteria');
    expect(parseValidatorCheck).toHaveBeenCalledWith(expect.anything(), 'correction_regression');
    expect(parseValidatorFollowUp).toHaveBeenCalledWith({ f: 1 });
    expect(parsed).toEqual({
      kind: 'parsed',
      verdict: { originalCriteria: check(), correctionRegression: check(), followUps: [followUp, followUp] },
    });
  });

  it('ignores advisory top-level metadata', () => {
    expect(parseValidatorResult(createValidatorResult({ note: 'x' }), request).kind).toBe('parsed');
  });

  it.each([undefined, 3, null])('refuses a request hash of %j as malformed', (hash) => {
    expect(
      parseValidatorResult(createValidatorResult({ [TARGETED_VALIDATION_REQUEST_HASH_KEY]: hash }), request),
    ).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('refuses a request hash that is not the issued one', () => {
    expect(
      parseValidatorResult(createValidatorResult({ [TARGETED_VALIDATION_REQUEST_HASH_KEY]: 'sha256:other' }), request),
    ).toMatchObject({ kind: 'rejected', reason: 'binding_mismatch' });
  });

  it.each([undefined, 3])('refuses a correction target of %j as malformed', (identity) => {
    expect(
      parseValidatorResult(createValidatorResult({ [CORRECTION_TARGET_IDENTITY_KEY]: identity }), request),
    ).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('refuses a correction target that is not the issued one', () => {
    expect(
      parseValidatorResult(createValidatorResult({ [CORRECTION_TARGET_IDENTITY_KEY]: 'sha256:other' }), request),
    ).toMatchObject({ kind: 'rejected', reason: 'binding_mismatch' });
  });

  it.each([undefined, 'x', {}, null])('refuses follow_ups of %j: the array is required', (followUps) => {
    expect(parseValidatorResult(createValidatorResult({ [FOLLOW_UPS_KEY]: followUps }), request)).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });
});

describe('parseValidatorResult rejections and regressions', () => {
  it.each([ORIGINAL_CRITERIA_KEY, CORRECTION_REGRESSION_KEY])('passes a rejection of %s through', (key) => {
    vi.mocked(parseValidatorCheck).mockImplementation((_value, name) =>
      name === key
        ? { kind: 'rejected', reason: 'malformed', detail: `bad ${name}` }
        : { kind: 'parsed', check: check() },
    );

    expect(parseValidatorResult(createValidatorResult(), request)).toEqual({
      kind: 'rejected',
      reason: 'malformed',
      detail: `bad ${key}`,
    });
  });

  it('passes the first follow-up rejection through', () => {
    vi.mocked(parseValidatorFollowUp).mockReturnValue({ kind: 'rejected', reason: 'unknown_field', detail: 'bad' });

    expect(parseValidatorResult(createValidatorResult({ [FOLLOW_UPS_KEY]: [{}] }), request)).toEqual({
      kind: 'rejected',
      reason: 'unknown_field',
      detail: 'bad',
    });
  });

  it('requires a named regression when a conclusive regression check failed', () => {
    vi.mocked(parseValidatorCheck)
      .mockReturnValueOnce({ kind: 'parsed', check: check() })
      .mockReturnValueOnce({ kind: 'parsed', check: check({ passed: false }) });

    expect(parseValidatorResult(createValidatorResult(), request)).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
      detail: expect.stringContaining('regressions'),
    });
  });

  it('accepts a failed regression check that names its regression', () => {
    const regressions = [{ location: 'src/a.ts:1', claim: 'c', proofRefs: ['p'] }];
    vi.mocked(parseValidatorCheck)
      .mockReturnValueOnce({ kind: 'parsed', check: check() })
      .mockReturnValueOnce({ kind: 'parsed', check: check({ passed: false, regressions }) });

    expect(parseValidatorResult(createValidatorResult(), request).kind).toBe('parsed');
  });

  it('does not ask for regressions when the failed regression check was not inspected', () => {
    vi.mocked(parseValidatorCheck)
      .mockReturnValueOnce({ kind: 'parsed', check: check() })
      .mockReturnValueOnce({
        kind: 'parsed',
        check: check({ passed: false, inspection: { unavailable: true, reason: 'r' } }),
      });

    expect(parseValidatorResult(createValidatorResult(), request).kind).toBe('parsed');
  });

  it('echoes the same identifiers the fixture uses', () => {
    expect(createValidatorResult()[TARGETED_VALIDATION_REQUEST_HASH_KEY]).toBe(REQUEST_HASH);
    expect(createValidatorResult()[CORRECTION_TARGET_IDENTITY_KEY]).toBe(CORRECTION_TARGET);
  });
});
