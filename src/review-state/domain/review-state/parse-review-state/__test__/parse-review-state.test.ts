import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseCapture } from '#review-state/domain/review-state/parse-capture/parse-capture.ts';
import { parseEscalation } from '#review-state/domain/review-state/parse-escalation/parse-escalation.ts';
import { parseReviewState } from '#review-state/domain/review-state/parse-review-state/parse-review-state.ts';
import { parseReviewerBackend } from '#review-state/domain/review-state/parse-reviewer-backend/parse-reviewer-backend.ts';
import { parseTarget } from '#review-state/domain/review-state/parse-target/parse-target.ts';
import { createReviewCapture, createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';

vi.mock('#review-state/domain/review-state/is-record/is-record.ts');
vi.mock('#review-state/domain/review-state/parse-capture/parse-capture.ts');
vi.mock('#review-state/domain/review-state/parse-escalation/parse-escalation.ts');
vi.mock('#review-state/domain/review-state/parse-reviewer-backend/parse-reviewer-backend.ts');
vi.mock('#review-state/domain/review-state/parse-target/parse-target.ts');

const base = createReviewState();
const escalation = { item: 1, id: 'sink', reason: 'why' };
const reviewer = {
  baseUrl: 'https://api.example.com/v1',
  temperature: 0,
  roles: { lens: { model: 'a' }, refuter: { model: 'a' }, validator: { model: 'a' } },
};
const raw = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  ...base,
  target: 'raw-target',
  ...overrides,
});

const mockParsers = (): void => {
  vi.mocked(isRecord).mockImplementation((value) => typeof value === 'object' && value !== null);
  vi.mocked(parseTarget).mockReturnValue(base.target);
  vi.mocked(parseEscalation).mockReturnValue(escalation);
  vi.mocked(parseReviewerBackend).mockReturnValue(reviewer);
  vi.mocked(parseCapture).mockReturnValue(createReviewCapture({ phaseEpoch: 1 }));
};

describe('parseReviewState: optional fields', () => {
  beforeEach(mockParsers);

  it('parses the required fields and parses the target through its own unit', () => {
    expect(parseReviewState(raw())).toEqual(base);
    expect(parseTarget).toHaveBeenCalledWith('raw-target');
  });

  it('parses every optional field when present', () => {
    const optional = {
      lensesReason: 'narrow',
      agent: 'claude',
      acknowledgementToken: 'tok',
      invalidationReason: 'why',
      escalation: { x: 1 },
    };

    expect(parseReviewState(raw(optional))).toEqual({ ...base, ...optional, escalation });
    expect(parseEscalation).toHaveBeenCalledWith({ x: 1 });
  });

  it('parses the frozen reviewer backend through its own unit', () => {
    expect(parseReviewState(raw({ reviewer: { x: 1 } }))).toEqual({ ...base, reviewer });
    expect(parseReviewerBackend).toHaveBeenCalledWith({ x: 1 });
  });

  it('parses the capture progress through its own unit when present', () => {
    expect(parseReviewState(raw({ capture: { x: 1 } }))).toEqual({
      ...base,
      capture: createReviewCapture({ phaseEpoch: 1 }),
    });
    expect(parseCapture).toHaveBeenCalledWith({ x: 1 });
  });

  it('parses a record that predates the capture field without adding it', () => {
    const parsed = parseReviewState(raw());

    expect(parsed).toEqual(base);
    expect(parsed).not.toHaveProperty('capture');
    expect(parseCapture).not.toHaveBeenCalled();
  });

  it('rejects an invalid capture', () => {
    vi.mocked(parseCapture).mockReturnValue(undefined);

    expect(parseReviewState(raw({ capture: {} }))).toBeUndefined();
  });

  it('rejects an invalid frozen reviewer backend', () => {
    vi.mocked(parseReviewerBackend).mockReturnValue(undefined);

    expect(parseReviewState(raw({ reviewer: {} }))).toBeUndefined();
  });
});

describe('parseReviewState', () => {
  beforeEach(mockParsers);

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
    ['a non-text invalidationReason', { invalidationReason: 5 }],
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
