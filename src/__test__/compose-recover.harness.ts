import { escalated } from '#__test__/compose-repair.harness.ts';
import { write } from '#__test__/compose-review.harness.ts';
import { run } from '#__test__/compose-verb-handlers-core.fixture.ts';

interface RecoverPlan {
  readonly predecessor_revision: string;
  readonly authorization_template: string;
}

const isPlan = (value: unknown): value is RecoverPlan =>
  typeof value === 'object' &&
  value !== null &&
  'predecessor_revision' in value &&
  typeof value.predecessor_revision === 'string' &&
  'authorization_template' in value &&
  typeof value.authorization_template === 'string';

// An escalated lineage whose worktree then changed again, so a successor has a new target to review.
export const escalatedThenMoved = async () => {
  const fixture = await escalated();
  write(fixture.worktree, 'src/a.ts', 'export const a = 3;\n');
  return fixture;
};

const FLAGS = (lineage: string, successor: string, disposition: string): Array<string> => [
  'recover',
  `--predecessor-lineage=${lineage}`,
  `--successor-lineage=${successor}`,
  `--disposition=${disposition}`,
];

export const recoverPreflight = async (
  worktree: string,
  lineage: string,
  successor: string,
  disposition = 'escalated',
) => {
  const result = await run(worktree, [...FLAGS(lineage, successor, disposition), '--preflight']);
  const plan: unknown = Reflect.get(new Object(result.body), 'plan');
  if (!isPlan(plan)) {
    throw new TypeError(`expected a recover plan, got ${JSON.stringify(result.body)}`);
  }
  return plan;
};

export const signedRecovery = (plan: RecoverPlan, actor = 'maintainer', reason = 'the target moved'): string =>
  plan.authorization_template.replace('<actor>', actor).replace('<reason>', reason);

export const recoverExecute = (
  worktree: string,
  lineage: string,
  successor: string,
  plan: RecoverPlan,
  authorization: string,
  disposition = 'escalated',
) =>
  run(worktree, [
    ...FLAGS(lineage, successor, disposition),
    `--expected-predecessor-revision=${plan.predecessor_revision}`,
    '--actor=maintainer',
    '--reason=the target moved',
    `--maintainer-authorization=${authorization}`,
  ]);

export type { RecoverPlan };
