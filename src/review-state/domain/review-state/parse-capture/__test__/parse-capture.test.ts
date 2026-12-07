import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseAdmittedRole } from '#review-state/domain/review-state/parse-admitted-role/parse-admitted-role.ts';
import { parseCapture } from '#review-state/domain/review-state/parse-capture/parse-capture.ts';
import { parseCorrection } from '#review-state/domain/review-state/parse-correction/parse-correction.ts';
import { parseUnachievableLens } from '#review-state/domain/review-state/parse-unachievable-lens/parse-unachievable-lens.ts';
import { createReviewCapture } from '#review-state/domain/review-state/review-state.mock.ts';

vi.mock('#review-state/domain/review-state/is-record/is-record.ts');
vi.mock('#review-state/domain/review-state/parse-admitted-role/parse-admitted-role.ts');
vi.mock('#review-state/domain/review-state/parse-correction/parse-correction.ts');
vi.mock('#review-state/domain/review-state/parse-unachievable-lens/parse-unachievable-lens.ts');

const role = {
  role: 'refuter' as const,
  order: 0,
  subjectHash: 's',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
};
const unachievable = { lens: 'risk' as const, order: 0, reason: 'x' };
const correction = { proposedLines: 4 };
const populated = createReviewCapture({
  phaseEpoch: 2,
  admittedRoles: [role],
  fixFindingIds: ['f1'],
  correction,
  validatorAttempts: ['sha256:h'],
  unachievable: [unachievable],
});
const raw = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  phaseEpoch: 2,
  admittedRoles: ['raw-role'],
  fixFindingIds: ['f1'],
  correction: 'raw-correction',
  validatorAttempts: ['sha256:h'],
  unachievable: ['raw-unachievable'],
  ...overrides,
});

describe('parseCapture', () => {
  beforeEach(() => {
    vi.mocked(isRecord).mockImplementation(
      (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
    );
    vi.mocked(parseAdmittedRole).mockReturnValue(role);
    vi.mocked(parseCorrection).mockReturnValue(correction);
    vi.mocked(parseUnachievableLens).mockReturnValue(unachievable);
  });

  it('parses every progress field through its own unit', () => {
    expect(parseCapture(raw())).toEqual(populated);
    expect(parseAdmittedRole).toHaveBeenCalledWith('raw-role');
    expect(parseCorrection).toHaveBeenCalledWith('raw-correction');
    expect(parseUnachievableLens).toHaveBeenCalledWith('raw-unachievable');
  });

  it('parses an empty capture phase without a correction', () => {
    const empty = { phaseEpoch: 0, admittedRoles: [], fixFindingIds: [], validatorAttempts: [], unachievable: [] };

    expect(parseCapture(empty)).toEqual(createReviewCapture());
    expect(parseCorrection).not.toHaveBeenCalled();
  });

  it.each([
    ['not an object', 'text'],
    ['a fractional epoch', raw({ phaseEpoch: 1.5 })],
    ['a missing epoch', raw({ phaseEpoch: undefined })],
    ['admitted roles that are not a list', raw({ admittedRoles: {} })],
    ['finding ids that are not a list', raw({ fixFindingIds: 'f1' })],
    ['a finding id that is not text', raw({ fixFindingIds: [1] })],
    ['attempts that are not a list', raw({ validatorAttempts: 'x' })],
    ['an attempt that is not text', raw({ validatorAttempts: [2] })],
    ['unachievable slots that are not a list', raw({ unachievable: null })],
  ])('rejects %s', (_label, value) => {
    expect(parseCapture(value)).toBeUndefined();
  });

  it('rejects an admitted role the parser refuses', () => {
    vi.mocked(parseAdmittedRole).mockReturnValue(undefined);

    expect(parseCapture(raw())).toBeUndefined();
  });

  it('rejects an unachievable slot the parser refuses', () => {
    vi.mocked(parseUnachievableLens).mockReturnValue(undefined);

    expect(parseCapture(raw())).toBeUndefined();
  });

  it('rejects a correction the parser refuses', () => {
    vi.mocked(parseCorrection).mockReturnValue(undefined);

    expect(parseCapture(raw())).toBeUndefined();
  });
});
