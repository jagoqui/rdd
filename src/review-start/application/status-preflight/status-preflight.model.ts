import type { CandidateRequest } from '#review-start/application/prepare-candidate/prepare-candidate.model.ts';

export type StatusPreflightRequest = Omit<CandidateRequest, 'targetEvidence'>;
