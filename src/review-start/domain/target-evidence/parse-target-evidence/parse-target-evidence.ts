import {
  TARGET_EVIDENCE_DIGEST_PATTERN,
  TARGET_EVIDENCE_TREE_PATTERN,
  TARGET_EVIDENCE_VERSION,
} from '#review-start/domain/target-evidence/target-evidence.constants.ts';
import type { ParsedTargetEvidence } from '#review-start/domain/target-evidence/target-evidence.model.ts';

const INVALID: ParsedTargetEvidence = { kind: 'invalid' };

export const parseTargetEvidence = (token: string): ParsedTargetEvidence => {
  const [version, kind, baseTree, candidateTree, ...digestParts] = token.split(':');
  const pathsDigest = digestParts.join(':');
  if (
    version !== TARGET_EVIDENCE_VERSION ||
    (kind !== 'current-changes' && kind !== 'base-diff') ||
    baseTree === undefined ||
    candidateTree === undefined ||
    !TARGET_EVIDENCE_TREE_PATTERN.test(baseTree) ||
    !TARGET_EVIDENCE_TREE_PATTERN.test(candidateTree) ||
    !TARGET_EVIDENCE_DIGEST_PATTERN.test(pathsDigest)
  ) {
    return INVALID;
  }
  return { kind: 'parsed', evidence: { kind, baseTree, candidateTree, pathsDigest } };
};
