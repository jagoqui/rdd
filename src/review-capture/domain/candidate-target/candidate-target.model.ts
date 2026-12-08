import type { CANDIDATE_TARGET_KINDS } from '#review-capture/domain/candidate-target/candidate-target.constants.ts';

export type CandidateTargetKind = (typeof CANDIDATE_TARGET_KINDS)[number];

export interface CandidateTarget {
  readonly kind: CandidateTargetKind;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly identity: string;
  readonly pathsDigest: string;
}
