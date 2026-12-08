import { isTestRiskPath } from '#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts';
import { HOT_PATH_TOKEN_SIGNALS } from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';
import type { RiskSignal } from '#assessment/domain/risk-reason/risk-reason.model.ts';

const TOKEN_SEPARATORS = /[/\\.\-_]+/;

const signalOfToken = (token: string): RiskSignal | undefined => HOT_PATH_TOKEN_SIGNALS.get(token);

export const hotPathRiskSignals = (path: string): ReadonlyArray<RiskSignal> => {
  if (isTestRiskPath(path)) {
    return [];
  }
  const signals = path
    .toLowerCase()
    .split(TOKEN_SEPARATORS)
    .map(signalOfToken)
    .filter((signal) => signal !== undefined);
  return [...new Set(signals)].sort();
};
