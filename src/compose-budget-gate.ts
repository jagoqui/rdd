import { readCandidateContext } from '#review-capture/application/context/read-candidate-context/read-candidate-context.ts';
import {
  DIFF_CAP_BYTES,
  PROMPT_OVERHEAD_RESERVE_BYTES,
  ROLE_PROMPT_BUDGET_BYTES,
} from '#review-capture/domain/context-limits/context-limits.constants.ts';
import { createTreeReader } from '#review-capture/infrastructure/tree-reader/tree-reader.adapter.ts';
import type { StartBudgetGate } from '#review-start/application/ports/start-budget-gate.port.ts';
import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';

const START_LIMITS = {
  promptBudgetBytes: ROLE_PROMPT_BUDGET_BYTES - PROMPT_OVERHEAD_RESERVE_BYTES,
  diffCapBytes: DIFF_CAP_BYTES,
};

export const createStartBudgetGate = (objects: ObjectDatabase): StartBudgetGate => {
  const contexts = { trees: createTreeReader(objects) };
  return {
    check: async (target) => {
      const outcome = await readCandidateContext(contexts, target, START_LIMITS);
      return outcome.kind === 'ready' ? { kind: 'within' } : { kind: outcome.kind };
    },
  };
};
