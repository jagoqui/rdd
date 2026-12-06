import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';
import { asciiLower } from '#assessment/domain/risk-evidence/ascii-lower/ascii-lower.ts';
import { hasExcludedRiskSegment } from '#assessment/domain/risk-evidence/has-excluded-risk-segment/has-excluded-risk-segment.ts';
import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';
import { pathBaseName } from '#assessment/domain/risk-evidence/path-base-name/path-base-name.ts';
import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';
import {
  README_BASE_PREFIX,
  SEMANTIC_SOURCE_EXTENSIONS,
} from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';

const hasAuthoredBytes = (stat: DiffStat): boolean =>
  stat.additions + stat.deletions !== 0 && !stat.binary && !stat.modeOnly && !stat.generated;

export const isSemanticRiskEligible = (stat: DiffStat): boolean => {
  if (!hasAuthoredBytes(stat) || hasExcludedRiskSegment(stat.path)) {
    return false;
  }
  if (asciiLower(pathBaseName(stat.path)).startsWith(README_BASE_PREFIX)) {
    return false;
  }
  return SEMANTIC_SOURCE_EXTENSIONS.has(asciiLower(pathExtension(stat.path))) || isConfigurationReviewPath(stat.path);
};
