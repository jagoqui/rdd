import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';
import { extractSingleJsonObject } from '#review-capture/domain/role-prompt/extract-single-json-object/extract-single-json-object.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';
import { createValidatorRequest, REQUEST_HASH } from '#review-capture/domain/validator/__test__/validator.fixture.ts';
import { admitValidatorResult } from '#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts';
import { decideValidatorOutcome } from '#review-capture/domain/validator/decide-validator-outcome/decide-validator-outcome.ts';
import { parseValidatorResult } from '#review-capture/domain/validator/parse-validator-result/parse-validator-result.ts';
import type { ValidatorCheck, ValidatorVerdict } from '#review-capture/domain/validator/validator.model.ts';

vi.mock('#review-capture/domain/role-prompt/extract-single-json-object/extract-single-json-object.ts');
vi.mock('#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts');
vi.mock('#review-capture/domain/role-prompt/digest-text/digest-text.ts');
vi.mock('#review-capture/domain/validator/parse-validator-result/parse-validator-result.ts');
vi.mock('#review-capture/domain/validator/decide-validator-outcome/decide-validator-outcome.ts');

const request = createValidatorRequest();
const check = (inspection: ValidatorCheck['inspection'] = { unavailable: false }): ValidatorCheck => ({
  passed: true,
  evidence: ['e'],
  regressions: [],
  inspection,
});
const verdict: ValidatorVerdict = { originalCriteria: check(), correctionRegression: check(), followUps: [] };

beforeEach(() => {
  vi.mocked(extractSingleJsonObject).mockReturnValue({ kind: 'extracted', value: { any: 1 } });
  vi.mocked(parseValidatorResult).mockReturnValue({ kind: 'parsed', verdict });
  vi.mocked(decideValidatorOutcome).mockReturnValue('passed');
  vi.mocked(hashRoleRequest).mockReturnValue('sha256:result');
  vi.mocked(digestText).mockReturnValue('sha256:artifact');
});

describe('admitValidatorResult', () => {
  it.each(['passed', 'failed'] as const)(
    'admits a %s verdict as the validator role bound to the request',
    (outcome) => {
      vi.mocked(decideValidatorOutcome).mockReturnValue(outcome);

      const decision = admitValidatorResult({ raw: 'RAW', request });

      const value = {
        requestHash: REQUEST_HASH,
        correctionTargetIdentity: request.correctionTargetIdentity,
        outcome,
        originalCriteria: verdict.originalCriteria,
        correctionRegression: verdict.correctionRegression,
        followUps: [],
      };
      expect(extractSingleJsonObject).toHaveBeenCalledWith('RAW');
      expect(parseValidatorResult).toHaveBeenCalledWith({ any: 1 }, request);
      expect(decideValidatorOutcome).toHaveBeenCalledWith(verdict.originalCriteria, verdict.correctionRegression);
      expect(hashRoleRequest).toHaveBeenCalledWith('rdd.review-validator-result/v1', value);
      expect(decision).toEqual({
        kind: 'verdict',
        outcome,
        verdict,
        role: {
          role: 'validator',
          order: 0,
          subjectHash: REQUEST_HASH,
          artifactDigest: 'sha256:artifact',
          resultHash: 'sha256:result',
          value,
        },
      });
    },
  );
});

describe('admitValidatorResult inconclusive and rejected payloads', () => {
  it('answers inconclusive with the attempt digest and the reason when the original criteria were not inspected', () => {
    vi.mocked(decideValidatorOutcome).mockReturnValue('inconclusive');
    vi.mocked(parseValidatorResult).mockReturnValue({
      kind: 'parsed',
      verdict: { ...verdict, originalCriteria: check({ unavailable: true, reason: 'cut off' }) },
    });

    expect(admitValidatorResult({ raw: 'RAW', request })).toEqual({
      kind: 'inconclusive',
      attemptDigest: 'sha256:artifact',
      reason: 'cut off',
    });
    expect(hashRoleRequest).not.toHaveBeenCalled();
  });

  it('takes the reason from the correction regression when only that check was not inspected', () => {
    vi.mocked(decideValidatorOutcome).mockReturnValue('inconclusive');
    vi.mocked(parseValidatorResult).mockReturnValue({
      kind: 'parsed',
      verdict: { ...verdict, correctionRegression: check({ unavailable: true, reason: 'no hunks' }) },
    });

    expect(admitValidatorResult({ raw: 'RAW', request })).toMatchObject({ kind: 'inconclusive', reason: 'no hunks' });
  });

  it('falls back to a fixed reason when neither check carries one', () => {
    vi.mocked(decideValidatorOutcome).mockReturnValue('inconclusive');

    expect(admitValidatorResult({ raw: 'RAW', request })).toMatchObject({
      kind: 'inconclusive',
      reason: 'the frozen evidence could not be read',
    });
  });

  it.each(['incomplete', 'ambiguous', 'oversized'] as const)('rejects a %s payload', (reason) => {
    vi.mocked(extractSingleJsonObject).mockReturnValue({ kind: 'rejected', reason });

    expect(admitValidatorResult({ raw: 'RAW', request })).toEqual({
      kind: 'rejected',
      reason,
      detail: expect.any(String),
    });
    expect(parseValidatorResult).not.toHaveBeenCalled();
  });

  it('passes a parse rejection through', () => {
    vi.mocked(parseValidatorResult).mockReturnValue({ kind: 'rejected', reason: 'binding_mismatch', detail: 'echo' });

    expect(admitValidatorResult({ raw: 'RAW', request })).toEqual({
      kind: 'rejected',
      reason: 'binding_mismatch',
      detail: 'echo',
    });
    expect(decideValidatorOutcome).not.toHaveBeenCalled();
  });
});
