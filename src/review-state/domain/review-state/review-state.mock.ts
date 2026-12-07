import { REVIEW_STATE_SCHEMA } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewCapture, ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

export const createReviewState = (overrides: Partial<ReviewState> = {}): ReviewState => ({
  schema: REVIEW_STATE_SCHEMA,
  lineage: 'review-0123456789abcdef',
  status: 'reviewing',
  worktree: '/repo',
  target: {
    kind: 'current-changes',
    baseTree: 'a'.repeat(40),
    candidateTree: 'b'.repeat(40),
    identity: `sha256:${'c'.repeat(64)}`,
    pathsDigest: `sha256:${'d'.repeat(64)}`,
  },
  tier: 'medium',
  lenses: ['risk', 'reliability'],
  correctionBudget: 2,
  changedLines: 40,
  consentChannel: 'relay',
  createdAt: '2026-12-06T10:00:00.000Z',
  ...overrides,
});

export const createReviewCapture = (overrides: Partial<ReviewCapture> = {}): ReviewCapture => ({
  phaseEpoch: 0,
  admittedRoles: [],
  fixFindingIds: [],
  validatorAttempts: [],
  unachievable: [],
  ...overrides,
});
