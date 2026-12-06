import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

export const classifyRiskLevel = (reasons: ReadonlyArray<RiskReason>): 'passive' | 'medium' | 'high' => {
  if (reasons.some((reason) => reason.signal !== undefined)) {
    return 'high';
  }
  return reasons.length === 1 && reasons[0]?.code === 'non_executable_only' ? 'passive' : 'medium';
};
