import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseEscalation } from '#review-state/domain/review-state/parse-escalation/parse-escalation.ts';
import { parseReviewState } from '#review-state/domain/review-state/parse-review-state/parse-review-state.ts';
import { parseTarget } from '#review-state/domain/review-state/parse-target/parse-target.ts';
import { createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';

vi.mock('#review-state/domain/review-state/is-record/is-record.ts');
vi.mock('#review-state/domain/review-state/parse-escalation/parse-escalation.ts');
vi.mock('#review-state/domain/review-state/parse-target/parse-target.ts');

const base = createReviewState();
const escalation = { item: 1, id: 'sink', reason: 'why' };
const raw = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  ...base,
  target: 'raw-target',
  ...overrides,
});

describe('parseReviewState', () => {
  beforeEach(() => {
    vi.mocked(isRecord).mockImplementation((value) => typeof value === 'object' && value !== null);
    vi.mocked(parseTarget).mockReturnValue(base.target);
    vi.mocked(parseEscalation).mockReturnValue(escalation);
  });

  it('parses the required fields and parses the target through its own unit', () => {
    expect(parseReviewState(raw())).toEqual(base);
    expect(parseTarget).toHaveBeenCalledWith('raw-target');
  });

  it('parses every optional field when present', () => {
    const optional = { lensesReason: 'narrow', agent: 'claude', acknowledgementToken: 'tok', escalation: { x: 1 } };

    expect(parseReviewState(raw(optional))).toEqual({ ...base, ...optional, escalation });
    expect(parseEscalation).toHaveBeenCalledWith({ x: 1 });
  });

  it('rejects a value that is not a record', () => {
    vi.mocked(isRecord).mockReturnValue(false);

    expect(parseReviewState('x')).toBeUndefined();
  });

  it('rejects an invalid target', () => {
    vi.mocked(parseTarget).mockReturnValue(undefined);

    expect(parseReviewState(raw())).toBeUndefined();
  });

  it('rejects an invalid escalation', () => {
    vi.mocked(parseEscalation).mockReturnValue(undefined);

    expect(parseReviewState(raw({ escalation: {} }))).toBeUndefined();
  });

  it.each([
    ['a foreign schema', { schema: 'other/v1' }],
    ['a missing lineage', { lineage: undefined }],
    ['a non-text worktree', { worktree: 4 }],
    ['a non-text createdAt', { createdAt: null }],
    ['an unknown status', { status: 'done' }],
    ['an unknown tier', { tier: 'low' }],
    ['an unknown consent channel', { consentChannel: 'cli' }],
    ['a fractional budget', { correctionBudget: 1.5 }],
    ['a negative budget', { correctionBudget: -1 }],
    ['a text budget', { correctionBudget: '2' }],
    ['a negative changedLines', { changedLines: -3 }],
    ['lenses that are not a list', { lenses: 'risk' }],
    ['an unknown lens', { lenses: ['risk', 'speed'] }],
    ['a non-text lensesReason', { lensesReason: 1 }],
    ['a non-text agent', { agent: [] }],
    ['a non-text acknowledgementToken', { acknowledgementToken: 5 }],
  ])('rejects %s', (_label, overrides) => {
    expect(parseReviewState(raw(overrides))).toBeUndefined();
  });

  it.each(['approved', 'escalated', 'invalidated', 'validating', 'correction_required'])(
    'accepts status %s',
    (status) => {
      expect(parseReviewState(raw({ status }))).toEqual({ ...base, status });
    },
  );
});
