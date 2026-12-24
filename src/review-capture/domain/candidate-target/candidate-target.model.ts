import type { CANDIDATE_TARGET_KINDS } from '#review-capture/domain/candidate-target/candidate-target.constants.ts';

export type CandidateTargetKind = (typeof CANDIDATE_TARGET_KINDS)[number];

export interface CandidateTarget {
  readonly kind: CandidateTargetKind;
  // Only `staged` is ever stored: absent is the workspace, so a correction reads the index only for a staged lineage.
  readonly projection?: 'staged';
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly identity: string;
  readonly pathsDigest: string;
}
