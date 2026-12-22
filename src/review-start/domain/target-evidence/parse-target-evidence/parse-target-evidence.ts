import {
  STAGED_TARGET_EVIDENCE_VERSION,
  TARGET_EVIDENCE_DIGEST_PATTERN,
  TARGET_EVIDENCE_TREE_PATTERN,
  TARGET_EVIDENCE_VERSION,
} from '#review-start/domain/target-evidence/target-evidence.constants.ts';
import type { ParsedTargetEvidence } from '#review-start/domain/target-evidence/target-evidence.model.ts';

const INVALID: ParsedTargetEvidence = { kind: 'invalid' };

const isTree = (value: string | undefined): value is string =>
  value !== undefined && TARGET_EVIDENCE_TREE_PATTERN.test(value);

const parseStaged = (parts: ReadonlyArray<string>): ParsedTargetEvidence => {
  const [, kind, projection, baseTree, candidateTree, ...digestParts] = parts;
  const pathsDigest = digestParts.join(':');
  // A staged base-diff collapses to a workspace one, so only current-changes carries the staged projection.
  if (
    kind !== 'current-changes' ||
    projection !== 'staged' ||
    !isTree(baseTree) ||
    !isTree(candidateTree) ||
    !TARGET_EVIDENCE_DIGEST_PATTERN.test(pathsDigest)
  ) {
    return INVALID;
  }
  return { kind: 'parsed', evidence: { kind, projection, baseTree, candidateTree, pathsDigest } };
};

export const parseTargetEvidence = (token: string): ParsedTargetEvidence => {
  const parts = token.split(':');
  if (parts[0] === STAGED_TARGET_EVIDENCE_VERSION) {
    return parseStaged(parts);
  }
  const [version, kind, baseTree, candidateTree, ...digestParts] = parts;
  const pathsDigest = digestParts.join(':');
  if (
    version !== TARGET_EVIDENCE_VERSION ||
    (kind !== 'current-changes' && kind !== 'base-diff' && kind !== 'base-workspace-overlay') ||
    !isTree(baseTree) ||
    !isTree(candidateTree) ||
    !TARGET_EVIDENCE_DIGEST_PATTERN.test(pathsDigest)
  ) {
    return INVALID;
  }
  return { kind: 'parsed', evidence: { kind, baseTree, candidateTree, pathsDigest } };
};
