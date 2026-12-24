import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  newRepository,
  readRecord,
  start,
  stringField,
  transactionsDir,
  write,
} from '#__test__/compose-review.harness.ts';
import { run } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { createRecord } from '#review-state/domain/review-state/create-record/create-record.ts';
import { encodeRecord } from '#review-state/domain/review-state/encode-record/encode-record.ts';
import { parseReviewState } from '#review-state/domain/review-state/parse-review-state/parse-review-state.ts';
import type { ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

export const validator = (outcome: 'failed' | 'passed') => ({
  role: 'validator' as const,
  order: 4,
  subjectHash: `sha256:${'1'.repeat(64)}`,
  artifactDigest: `sha256:${'2'.repeat(64)}`,
  resultHash: `sha256:${'3'.repeat(64)}`,
  value: { outcome },
});

export const recordPath = (worktree: string, lineage: string): string =>
  join(transactionsDir(worktree), 'v2', lineage, 'review-state.json');

export const replaceState = (worktree: string, lineage: string, state: ReviewState): string => {
  const record = createRecord(state);
  // The store keeps a record read-only, so the replacement removes it first.
  rmSync(recordPath(worktree, lineage));
  writeFileSync(recordPath(worktree, lineage), encodeRecord(record));
  return record.revision;
};

// A started lineage moved to `escalated` the way a failed targeted validator leaves it.
export const escalated = async () => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  const created = await start(worktree, { consent: 'granted' });
  const lineage = stringField(created, 'lineage_id');
  const parsed = parseReviewState(Reflect.get(new Object(readRecord(worktree, lineage)), 'state'));
  if (parsed === undefined) {
    throw new TypeError('expected a started state');
  }
  const state: ReviewState = {
    ...parsed,
    status: 'escalated',
    capture: {
      phaseEpoch: 0,
      admittedRoles: [validator('failed')],
      fixFindingIds: ['finding-1'],
      correction: { proposedLines: 3, snapshot: `sha256:${'4'.repeat(64)}`, actualLines: 3, fixDeltaHash: 'delta' },
      validatorAttempts: [],
      unachievable: [],
    },
  };
  replaceState(worktree, lineage, state);
  return { worktree, lineage, state };
};

interface RepairPlanFields {
  readonly plan_digest: string;
  readonly authority_inventory_revision: string;
  readonly authorization_template: string;
}

const isPlanFields = (value: unknown): value is RepairPlanFields =>
  typeof value === 'object' &&
  value !== null &&
  'plan_digest' in value &&
  typeof value.plan_digest === 'string' &&
  'authority_inventory_revision' in value &&
  typeof value.authority_inventory_revision === 'string' &&
  'authorization_template' in value &&
  typeof value.authorization_template === 'string';

export const preflightOf = async ({ worktree, lineage }: { worktree: string; lineage: string }) => {
  const result = await run(worktree, ['repair', `--lineage=${lineage}`, '--preflight']);
  const plan: unknown = Reflect.get(new Object(result.body), 'plan');
  if (!isPlanFields(plan)) {
    throw new TypeError('expected a repair plan');
  }
  return plan;
};

export const execute = (
  { worktree, lineage }: { worktree: string; lineage: string },
  plan: RepairPlanFields,
  authorization: string,
) =>
  run(worktree, [
    'repair',
    `--lineage=${lineage}`,
    '--actor=maintainer',
    '--reason=validator rejected the correction',
    `--plan-digest=${plan.plan_digest}`,
    `--inventory-revision=${plan.authority_inventory_revision}`,
    `--maintainer-authorization=${authorization}`,
  ]);

export const signed = (plan: RepairPlanFields): string =>
  plan.authorization_template.replace('<actor>', 'maintainer').replace('<reason>', 'validator rejected the correction');
