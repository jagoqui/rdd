import { asciiLower } from '#assessment/domain/risk-evidence/ascii-lower/ascii-lower.ts';
import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';
import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';
import { SEMANTIC_SOURCE_EXTENSIONS } from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';

const stripSemanticExtension = (segment: string): string => {
  const extension = pathExtension(segment);
  const known = SEMANTIC_SOURCE_EXTENSIONS.has(asciiLower(extension)) || isConfigurationReviewPath(segment);
  return known ? segment.slice(0, segment.length - extension.length) : segment;
};

const hasAdjacentServiceToken = (segment: string): boolean => {
  const tokens = asciiLower(segment)
    .split(/[-_]/)
    .filter((token) => token !== '');
  return tokens.some((token, index) => token === 'service' && tokens[index + 1] === 'token');
};

export const isServiceTokenReviewPath = (path: string): boolean =>
  path.split('/').some((segment) => hasAdjacentServiceToken(stripSemanticExtension(segment)));
