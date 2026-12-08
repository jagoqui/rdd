import { asciiLower } from '#assessment/domain/risk-evidence/ascii-lower/ascii-lower.ts';
import { EXCLUDED_RISK_SEGMENTS } from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';

export const hasExcludedRiskSegment = (path: string): boolean =>
  path.split('/').some((segment) => EXCLUDED_RISK_SEGMENTS.has(asciiLower(segment)));
