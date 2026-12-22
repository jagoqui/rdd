import {
  STAGED_TARGET_EVIDENCE_VERSION,
  TARGET_EVIDENCE_VERSION,
} from '#review-start/domain/target-evidence/target-evidence.constants.ts';
import type { TargetEvidence } from '#review-start/domain/target-evidence/target-evidence.model.ts';

export const formatTargetEvidence = ({
  kind,
  projection,
  baseTree,
  candidateTree,
  pathsDigest,
}: TargetEvidence): string =>
  projection === 'staged'
    ? [STAGED_TARGET_EVIDENCE_VERSION, kind, projection, baseTree, candidateTree, pathsDigest].join(':')
    : [TARGET_EVIDENCE_VERSION, kind, baseTree, candidateTree, pathsDigest].join(':');
