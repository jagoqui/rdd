import { CANDIDATE_UNREADABLE_REASON } from '#review-capture/application/context/context.constants.ts';
import type { ContextPorts } from '#review-capture/application/context/context.model.ts';
import { loadFileChanges } from '#review-capture/application/context/load-file-changes/load-file-changes.ts';
import type { CandidateContextOutcome } from '#review-capture/application/ports/candidate-context-reader.port.ts';
import { buildCandidateContext } from '#review-capture/domain/candidate-context/build-candidate-context/build-candidate-context.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type { ContextLimits } from '#review-capture/domain/context-limits/context-limits.model.ts';

export const readCandidateContext = async (
  ports: ContextPorts,
  target: CandidateTarget,
  limits: ContextLimits,
): Promise<CandidateContextOutcome> => {
  try {
    return buildCandidateContext({ target, changes: await loadFileChanges(ports, target), limits });
  } catch {
    return { kind: 'unreadable', reason: CANDIDATE_UNREADABLE_REASON };
  }
};
