import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

const compareText = (left: string, right: string): number => {
  if (left === right) {
    return 0;
  }
  return left < right ? -1 : 1;
};

const compareReasons = (left: RiskReason, right: RiskReason): number =>
  compareText(left.code, right.code) ||
  compareText(left.signal ?? '', right.signal ?? '') ||
  compareText(left.path ?? '', right.path ?? '');

const evidenceKey = (reason: RiskReason): string => `${reason.code}\0${reason.signal ?? ''}`;

export const canonicalizeRiskReasons = (reasons: ReadonlyArray<RiskReason>): ReadonlyArray<RiskReason> => {
  const firstByEvidence = new Map<string, RiskReason>();
  for (const reason of [...reasons].sort(compareReasons)) {
    const key = evidenceKey(reason);
    if (!firstByEvidence.has(key)) {
      firstByEvidence.set(key, reason);
    }
  }
  return [...firstByEvidence.values()];
};
