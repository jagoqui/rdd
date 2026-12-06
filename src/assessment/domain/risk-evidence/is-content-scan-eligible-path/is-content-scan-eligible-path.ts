import { asciiLower } from '#assessment/domain/risk-evidence/ascii-lower/ascii-lower.ts';
import { hasExcludedRiskSegment } from '#assessment/domain/risk-evidence/has-excluded-risk-segment/has-excluded-risk-segment.ts';
import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';
import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';
import {
  SEMANTIC_SOURCE_EXTENSIONS,
  TEXT_EXTENSION,
} from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';

export const isContentScanEligiblePath = (path: string): boolean => {
  if (hasExcludedRiskSegment(path)) {
    return false;
  }
  const extension = asciiLower(pathExtension(path));
  return SEMANTIC_SOURCE_EXTENSIONS.has(extension) || extension === TEXT_EXTENSION || isConfigurationReviewPath(path);
};
