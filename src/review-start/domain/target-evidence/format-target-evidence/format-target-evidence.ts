import { TARGET_EVIDENCE_VERSION } from '#review-start/domain/target-evidence/target-evidence.constants.ts';
import type { TargetEvidence } from '#review-start/domain/target-evidence/target-evidence.model.ts';

export const formatTargetEvidence = ({ kind, baseTree, candidateTree, pathsDigest }: TargetEvidence): string =>
  [TARGET_EVIDENCE_VERSION, kind, baseTree, candidateTree, pathsDigest].join(':');
