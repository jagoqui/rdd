import { findContradictedPaths } from '#assessment/application/assess-candidate/find-contradicted-paths/find-contradicted-paths.ts';
import { isPassiveCandidateStat } from '#assessment/application/assess-candidate/is-passive-candidate-stat/is-passive-candidate-stat.ts';
import { mergeRiskEvidence } from '#assessment/application/assess-candidate/merge-risk-evidence/merge-risk-evidence.ts';
import { scanContentEvidence } from '#assessment/application/assess-candidate/scan-content-evidence/scan-content-evidence.ts';
import type { CandidateChange } from '#assessment/application/read-candidate-changes/candidate-change.model.ts';
import type { RiskLevel } from '#assessment/domain/assessment/assessment.model.ts';
import { classifyRiskLevel } from '#assessment/domain/risk-evidence/classify-risk-level/classify-risk-level.ts';
import { deriveRiskReasons } from '#assessment/domain/risk-evidence/derive-risk-reasons/derive-risk-reasons.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

interface Classification {
  readonly risk: RiskLevel;
  readonly reasons: ReadonlyArray<RiskReason>;
}

// I5: the tier comes only from evidence in the candidate, never from its size.
export const classifyChanges = async (changes: ReadonlyArray<CandidateChange>): Promise<Classification> => {
  const stats = changes.map(({ stat }) => stat);
  const contradictedPaths = await findContradictedPaths(changes, isPassiveCandidateStat);
  const pathReasons = deriveRiskReasons({ stats, contradictedPaths, isPassiveCandidate: isPassiveCandidateStat });
  const reasons = mergeRiskEvidence(pathReasons, await scanContentEvidence(changes));
  return { risk: classifyRiskLevel(reasons), reasons };
};
