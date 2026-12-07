import { FIX_DIFF_BASE_MISMATCH_REASON } from '#review-capture/application/correction/correction.constants.ts';
import type {
  SettleCorrectionInput,
  SettleCorrectionPorts,
  SettledCorrection,
} from '#review-capture/application/correction/correction.model.ts';
import { evaluateCorrection } from '#review-capture/domain/correction/evaluate-correction/evaluate-correction.ts';
import { fixDeltaHash } from '#review-capture/domain/correction/fix-delta-hash/fix-delta-hash.ts';

export const settleCorrection = async (
  { freezer }: SettleCorrectionPorts,
  { previousTarget, originalPaths, budget, proposedLines, fixFindingIds }: SettleCorrectionInput,
): Promise<SettledCorrection> => {
  const frozen = await freezer.freeze({ previousTarget });
  if (frozen.kind === 'unavailable') {
    return frozen;
  }
  if (frozen.target.baseTree !== previousTarget.candidateTree) {
    return { kind: 'unavailable', reason: FIX_DIFF_BASE_MISMATCH_REASON };
  }
  const evaluation = evaluateCorrection({
    budget,
    proposedLines,
    actualChangedLines: frozen.changedLines,
    originalPaths,
    correctedPaths: frozen.changedPaths,
  });
  if (evaluation.outcome === 'empty_correction') {
    return { kind: 'empty_correction' };
  }
  return {
    kind: 'settled',
    nextStatus: evaluation.outcome === 'within_budget' ? 'validating' : 'escalated',
    evaluation,
    actualLines: frozen.changedLines,
    fixTarget: frozen.target,
    changedPaths: frozen.changedPaths,
    fixDeltaHash: fixDeltaHash({
      identity: frozen.target.identity,
      paths: frozen.changedPaths,
      fixFindingIds,
    }),
  };
};
