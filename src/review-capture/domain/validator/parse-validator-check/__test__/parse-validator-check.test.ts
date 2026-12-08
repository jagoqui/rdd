import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';
import { parseValidatorCheck } from '#review-capture/domain/validator/parse-validator-check/parse-validator-check.ts';
import { parseValidatorInspection } from '#review-capture/domain/validator/parse-validator-inspection/parse-validator-inspection.ts';
import { parseValidatorRegression } from '#review-capture/domain/validator/parse-validator-regression/parse-validator-regression.ts';
import {
  EVIDENCE_KEY,
  INSPECTION_KEY,
  PASSED_KEY,
  REGRESSIONS_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';

vi.mock('#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts');
vi.mock('#review-capture/domain/validator/parse-validator-inspection/parse-validator-inspection.ts');
vi.mock('#review-capture/domain/validator/parse-validator-regression/parse-validator-regression.ts');

const regression = { location: 'src/a.ts:1', claim: 'c', proofRefs: ['p'] };
const valid = { [PASSED_KEY]: false, [EVIDENCE_KEY]: ['e'], [REGRESSIONS_KEY]: [{ r: 1 }], [INSPECTION_KEY]: { i: 1 } };

describe('parseValidatorCheck', () => {
  beforeEach(() => {
    vi.mocked(readProofRefs).mockReturnValue(['e']);
    vi.mocked(parseValidatorInspection).mockReturnValue({ kind: 'parsed', inspection: { unavailable: false } });
    vi.mocked(parseValidatorRegression).mockReturnValue({ kind: 'parsed', regression });
  });

  it('parses a check with its boolean verdict, evidence, regressions and typed inspection', () => {
    expect(parseValidatorCheck(valid, 'correction_regression')).toEqual({
      kind: 'parsed',
      check: { passed: false, evidence: ['e'], regressions: [regression], inspection: { unavailable: false } },
    });
    expect(parseValidatorInspection).toHaveBeenCalledWith({ i: 1 }, 'correction_regression');
    expect(parseValidatorRegression).toHaveBeenCalledWith({ r: 1 });
    expect(readProofRefs).toHaveBeenCalledWith(['e']);
  });

  it('defaults the regressions to none when they are omitted', () => {
    expect(parseValidatorCheck({ [PASSED_KEY]: true, [EVIDENCE_KEY]: ['e'] }, 'original_criteria')).toEqual({
      kind: 'parsed',
      check: { passed: true, evidence: ['e'], regressions: [], inspection: { unavailable: false } },
    });
  });

  it.each([null, 'x', [], 2])('refuses %j as not an object', (value) => {
    expect(parseValidatorCheck(value, 'original_criteria')).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('refuses an extra field', () => {
    expect(parseValidatorCheck({ ...valid, note: 1 }, 'original_criteria')).toMatchObject({
      kind: 'rejected',
      reason: 'unknown_field',
    });
  });

  it.each([undefined, 'true', 1, null])('refuses passed of %j: it must be a boolean', (passed) => {
    expect(parseValidatorCheck({ ...valid, [PASSED_KEY]: passed }, 'original_criteria')).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
      detail: expect.stringContaining('original_criteria'),
    });
  });

  it('refuses evidence that is not concrete', () => {
    vi.mocked(readProofRefs).mockReturnValue(undefined);

    expect(parseValidatorCheck(valid, 'original_criteria')).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('passes an inspection rejection through', () => {
    vi.mocked(parseValidatorInspection).mockReturnValue({ kind: 'rejected', reason: 'malformed', detail: 'no reason' });

    expect(parseValidatorCheck(valid, 'original_criteria')).toEqual({
      kind: 'rejected',
      reason: 'malformed',
      detail: 'no reason',
    });
  });

  it('refuses regressions that are not a list', () => {
    expect(parseValidatorCheck({ ...valid, [REGRESSIONS_KEY]: 'x' }, 'correction_regression')).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it('passes the first regression rejection through', () => {
    vi.mocked(parseValidatorRegression).mockReturnValue({ kind: 'rejected', reason: 'unknown_field', detail: 'bad' });

    expect(parseValidatorCheck(valid, 'correction_regression')).toEqual({
      kind: 'rejected',
      reason: 'unknown_field',
      detail: 'bad',
    });
  });
});
