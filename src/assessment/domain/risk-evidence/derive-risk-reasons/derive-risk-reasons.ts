import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';
import { canonicalizeRiskReasons } from '#assessment/domain/risk-evidence/canonicalize-risk-reasons/canonicalize-risk-reasons.ts';
import { fallbackRiskReason } from '#assessment/domain/risk-evidence/fallback-risk-reason/fallback-risk-reason.ts';
import { hotPathRiskSignals } from '#assessment/domain/risk-evidence/hot-path-risk-signals/hot-path-risk-signals.ts';
import { isExecutableModeChanged } from '#assessment/domain/risk-evidence/is-executable-mode-changed/is-executable-mode-changed.ts';
import { isSemanticRiskEligible } from '#assessment/domain/risk-evidence/is-semantic-risk-eligible/is-semantic-risk-eligible.ts';
import { isServiceTokenReviewPath } from '#assessment/domain/risk-evidence/is-service-token-review-path/is-service-token-review-path.ts';
import { isShellReviewPath } from '#assessment/domain/risk-evidence/is-shell-review-path/is-shell-review-path.ts';
import { isTestRiskPath } from '#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

const nameEvidence = (stat: DiffStat): ReadonlyArray<RiskReason> => {
  if (!isSemanticRiskEligible(stat)) {
    return [];
  }
  const { path } = stat;
  const reasons: Array<RiskReason> = [];
  if (isServiceTokenReviewPath(path) && !isTestRiskPath(path)) {
    reasons.push({ code: 'service_token', signal: 'auth', path });
  }
  if (isShellReviewPath(path)) {
    reasons.push({ code: 'shell_source', signal: 'shell_process', path });
  }
  return reasons;
};

const modeEvidence = (stat: DiffStat): ReadonlyArray<RiskReason> =>
  isExecutableModeChanged(stat.oldMode, stat.newMode)
    ? [{ code: 'executable_mode', signal: 'permissions', path: stat.path }]
    : [];

const hotPathEvidence = (stat: DiffStat): ReadonlyArray<RiskReason> =>
  stat.generated ? [] : hotPathRiskSignals(stat.path).map((signal) => ({ code: 'hot_path', signal, path: stat.path }));

export const deriveRiskReasons = (input: {
  readonly stats: ReadonlyArray<DiffStat>;
  readonly contradictedPaths: ReadonlySet<string>;
  readonly isPassiveCandidate: (stat: DiffStat) => boolean;
}): ReadonlyArray<RiskReason> => {
  const evidence = input.stats.flatMap((stat) => [
    ...nameEvidence(stat),
    ...modeEvidence(stat),
    ...hotPathEvidence(stat),
  ]);
  return canonicalizeRiskReasons(evidence.length > 0 ? evidence : [fallbackRiskReason(input)]);
};
