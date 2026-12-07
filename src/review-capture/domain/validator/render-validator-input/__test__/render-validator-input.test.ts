import { toFixFindingWire } from '#review-capture/domain/correction-plan/to-fix-finding-wire/to-fix-finding-wire.ts';
import { createValidatorRequest } from '#review-capture/domain/validator/__test__/validator.fixture.ts';
import { renderValidatorInput } from '#review-capture/domain/validator/render-validator-input/render-validator-input.ts';
import {
  CORRECTION_PATHS_KEY,
  CORRECTION_TARGET_IDENTITY_KEY,
  FIX_FINDING_IDS_KEY,
  FIX_FINDINGS_KEY,
  REQUEST_HASH_KEY,
  VALIDATION_REQUEST_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';

vi.mock('#review-capture/domain/correction-plan/to-fix-finding-wire/to-fix-finding-wire.ts');

describe('renderValidatorInput', () => {
  beforeEach(() => {
    vi.mocked(toFixFindingWire).mockImplementation(({ id }) => ({ wired: id }));
  });

  it('renders the frozen policy verbatim before the validation request as one canonical JSON line', () => {
    const request = createValidatorRequest({ policy: 'line one\nline two' });

    const input = renderValidatorInput(request);

    const [policyBlock, requestLine] = input.split('\nRDD_REVIEW_POLICY_END\n');
    expect(policyBlock).toBe('RDD_REVIEW_POLICY\nline one\nline two');
    expect(requestLine).not.toContain('\n');
    expect(JSON.parse(requestLine ?? '')).toEqual({
      [VALIDATION_REQUEST_KEY]: {
        schema: 'rdd.review-validator-request/v1',
        [REQUEST_HASH_KEY]: request.requestHash,
        [FIX_FINDING_IDS_KEY]: ['R3-001'],
        [FIX_FINDINGS_KEY]: [{ wired: 'R3-001' }],
        [CORRECTION_PATHS_KEY]: ['src/a.ts'],
        [CORRECTION_TARGET_IDENTITY_KEY]: request.correctionTargetIdentity,
      },
    });
  });

  it('keeps an empty policy as an empty block', () => {
    expect(
      renderValidatorInput(createValidatorRequest({ policy: '' })).startsWith(
        'RDD_REVIEW_POLICY\n\nRDD_REVIEW_POLICY_END\n',
      ),
    ).toBe(true);
  });
});
