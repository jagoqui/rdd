import type { CandidateRequest } from '#review-start/application/prepare-candidate/prepare-candidate.model.ts';

export type RangeRequest = Pick<
  CandidateRequest,
  | 'agent'
  | 'baseRef'
  | 'committedOnly'
  | 'escalateItem'
  | 'escalateReason'
  | 'projection'
  | 'untracked'
  | 'workspaceOverlay'
>;

export type SelectionRequest = Pick<CandidateRequest, 'focus' | 'lenses' | 'lensesReason' | 'locale'>;
