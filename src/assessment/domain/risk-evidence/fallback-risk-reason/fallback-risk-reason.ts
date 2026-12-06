import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';
import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';
import { isEmptyContentStat } from '#assessment/domain/risk-evidence/is-empty-content-stat/is-empty-content-stat.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

export const fallbackRiskReason = (input: {
  readonly stats: ReadonlyArray<DiffStat>;
  readonly contradictedPaths: ReadonlySet<string>;
  readonly isPassiveCandidate: (stat: DiffStat) => boolean;
}): RiskReason => {
  for (const stat of input.stats) {
    if (stat.generated) {
      continue;
    }
    if (isConfigurationReviewPath(stat.path)) {
      return { code: 'configuration_change', path: stat.path };
    }
    if (input.contradictedPaths.has(stat.path) || !input.isPassiveCandidate(stat)) {
      return { code: isEmptyContentStat(stat) ? 'empty_content' : 'executable_change', path: stat.path };
    }
  }
  return { code: 'non_executable_only' };
};
