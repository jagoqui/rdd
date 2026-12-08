import { canonicalizeRiskReasons } from '#assessment/domain/risk-evidence/canonicalize-risk-reasons/canonicalize-risk-reasons.ts';
import type { RiskReason, RiskReasonCode } from '#assessment/domain/risk-reason/risk-reason.model.ts';

const FALLBACK_CODES: ReadonlySet<RiskReasonCode> = new Set([
  'non_executable_only',
  'configuration_change',
  'executable_change',
  'empty_content',
]);

// A fallback reason only says "nothing else applies", so it goes away once the content scan found evidence.
export const mergeRiskEvidence = (
  pathReasons: ReadonlyArray<RiskReason>,
  scanReasons: ReadonlyArray<RiskReason>,
): ReadonlyArray<RiskReason> =>
  scanReasons.length === 0
    ? pathReasons
    : canonicalizeRiskReasons([...pathReasons.filter(({ code }) => !FALLBACK_CODES.has(code)), ...scanReasons]);
