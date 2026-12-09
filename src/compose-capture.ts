import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import type { CapturePortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { createCorrectionFreezer } from '#compose-capture-freezer.ts';
import { createRoleRunner } from '#compose-capture-runner.ts';
import { createCaptureRecordStore } from '#compose-capture-store.ts';
import { credentialsOf } from '#compose-credentials.ts';
import { createStateStore } from '#compose-state-store.ts';
import type { ValidationPorts } from '#review-capture/application/capture/capture-validation/capture-validation.model.ts';
import { readCandidateContext } from '#review-capture/application/context/read-candidate-context/read-candidate-context.ts';
import { readChangedLineIndex } from '#review-capture/application/context/read-changed-line-index/read-changed-line-index.ts';
import {
  DIFF_CAP_BYTES,
  ROLE_PROMPT_BUDGET_BYTES,
} from '#review-capture/domain/context-limits/context-limits.constants.ts';
import lensSchema from '#review-capture/domain/lens-result/rdd-review-lens-result.schema.json' with { type: 'json' };
import refuterSchema from '#review-capture/domain/refuter/rdd-review-refuter-result.schema.json' with { type: 'json' };
import validatorSchema from '#review-capture/domain/validator/rdd-review-validator-result.schema.json' with {
  type: 'json',
};
import { createTreeReader } from '#review-capture/infrastructure/tree-reader/tree-reader.adapter.ts';
import { createOpenAiCompatibleChatClient } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/create-openai-compatible-chat-client/create-openai-compatible-chat-client.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

const ACKNOWLEDGEMENT_TOKEN_BYTES = 32;

export const createCapturePorts = async (requested: CapturePortsOptions): Promise<ValidationPorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const repository = createRepositoryPorts({ fs: requested.fs });
  const layout = await repository.layoutReader.discover(worktree, []);
  const trees = createTreeReader(repository.openObjectDatabase(layout.commonDir, DEFAULT_NAMESPACE));
  const stateStore = createStateStore(requested, join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions'));
  return {
    store: createCaptureRecordStore(stateStore),
    runner: createRoleRunner(
      {
        client: createOpenAiCompatibleChatClient({ fetch: requested.fetch }),
        credentials: credentialsOf(requested),
      },
      requested.telemetry === undefined ? undefined : { sink: requested.telemetry, clock: requested.clock },
    ),
    contexts: { read: (target, limits) => readCandidateContext({ trees }, target, limits) },
    changedLines: { read: (target) => readChangedLineIndex({ trees }, target) },
    tokens: { next: () => randomBytes(ACKNOWLEDGEMENT_TOKEN_BYTES).toString('hex') },
    schemas: {
      lens: JSON.stringify(lensSchema),
      refuter: JSON.stringify(refuterSchema),
      validator: JSON.stringify(validatorSchema),
    },
    limits: { promptBudgetBytes: ROLE_PROMPT_BUDGET_BYTES, diffCapBytes: DIFF_CAP_BYTES },
    freezer: createCorrectionFreezer(repository, layout.worktree, trees),
  };
};
