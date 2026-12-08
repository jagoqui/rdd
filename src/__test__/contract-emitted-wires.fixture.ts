import { field, newRepository, REVIEWER_ENV, sandbox, write } from '#__test__/compose-review.harness.ts';
import { bodyOf, callReview, connect } from '#__test__/compose-server.fixture.ts';

import type { EmittedWires } from '#__test__/contract-emitted-wires.model.ts';

type Client = Awaited<ReturnType<typeof connect>>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const nextTransitionTokens = (wire: Record<string, unknown>): Array<string> => {
  const transition = field(wire, 'next_transition');
  const args = isRecord(transition) ? field(transition, 'arguments') : undefined;
  if (!Array.isArray(args)) {
    throw new TypeError('expected next_transition arguments');
  }
  return args.flatMap((entry) => {
    const token = isRecord(entry) ? field(entry, 'token') : undefined;
    return typeof token === 'string' ? [token] : [];
  });
};

const emit = async (client: Client): Promise<EmittedWires> => {
  const capabilities = bodyOf(await callReview(client, ['capabilities']));
  const consent = bodyOf(await callReview(client, ['start']));
  const start = bodyOf(await callReview(client, ['start', '--consent=granted']));
  const status = bodyOf(await callReview(client, ['status', ...nextTransitionTokens(start)]));
  return { capabilities, consent, start, status };
};

// The same change the reference consent and start fixtures describe: one added shell line in scripts/deploy.sh.
const shellScriptChange = (): string => {
  const worktree = newRepository();
  write(worktree, 'scripts/deploy.sh', 'rm -rf "$1"\n');
  sandbox.git(worktree, ['add', '--intent-to-add', 'scripts/deploy.sh']);
  return worktree;
};

let memo: Promise<EmittedWires> | undefined;

export const emittedWires = (): Promise<EmittedWires> => {
  memo ??= connect(shellScriptChange(), { env: REVIEWER_ENV }).then(emit);
  return memo;
};
