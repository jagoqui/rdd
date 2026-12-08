import type { ApprovedAuthorityState } from '#review-acknowledge/domain/approved-authority/approved-authority.model.ts';

export const createApprovedState = (overrides: Partial<ApprovedAuthorityState> = {}): ApprovedAuthorityState => ({
  lineage: 'review-0123456789abcdef',
  worktree: '/repo',
  status: 'approved',
  target: { identity: `sha256:${'c'.repeat(64)}`, candidateTree: 'a'.repeat(40) },
  acknowledgementToken: 'c'.repeat(64),
  ...overrides,
});
