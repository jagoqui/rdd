import { join } from 'node:path';

import type { ReviewStateStore, StartRequest } from '#review-state/application/ports/review-state-store.port.ts';
import { lineageIdFor } from '#review-state/domain/lineage-id/lineage-id-for/lineage-id-for.ts';
import type { ReviewRecord } from '#review-state/domain/review-state/review-state.model.ts';
import { createFileStoreLock } from '#review-state/infrastructure/file-store-lock/file-store-lock.adapter.ts';
import { createLocalReviewStateStore } from '#review-state/infrastructure/local-review-state-store/local-review-state-store.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';

export const sandbox = createGitSandbox();
export const WORKTREE = '/work/repo';
const identityOf = (suffix: string): string => `sha256:${suffix.repeat(64)}`;

export const requestFor = (suffix = 'c', overrides: Partial<StartRequest> = {}): StartRequest => ({
  lineage: lineageIdFor({ worktree: WORKTREE, targetIdentity: identityOf(suffix) }),
  status: 'reviewing',
  worktree: WORKTREE,
  target: {
    kind: 'current-changes',
    baseTree: 'a'.repeat(40),
    candidateTree: 'b'.repeat(40),
    identity: identityOf(suffix),
    pathsDigest: identityOf('d'),
  },
  tier: 'medium',
  lenses: ['risk', 'reliability'],
  correctionBudget: 2,
  changedLines: 40,
  consentChannel: 'relay',
  ...overrides,
});

export const newStore = (dir = sandbox.makeTempDir('rdd-review-state-'), timeoutMs = 10_000) => {
  let tick = 0;
  const nextTick = (): number => {
    tick += 1;
    return tick - 1;
  };
  const lock = createFileStoreLock({ lockPath: join(dir, 'v2', 'LOCK'), timeoutMs, pollMs: 2 });
  const clock = { now: () => new Date(Date.UTC(2026, 11, 6, 10, 0, nextTick())) };
  const store: ReviewStateStore = createLocalReviewStateStore({
    fs: createNodeRepositoryFs(),
    lock,
    reviewTransactionsDir: dir,
    clock,
  });
  return { dir, store };
};

export const startOnce = async (store: ReviewStateStore, request: StartRequest): Promise<ReviewRecord> => {
  const outcome = await store.createOrReplayStart(request);
  if (outcome.kind !== 'created') {
    throw new Error(`expected a created record, got ${outcome.kind}`);
  }
  return outcome.record;
};

export const gate = () => {
  const control: { open: () => void } = { open: () => undefined };
  const promise = new Promise<void>((resolve) => {
    control.open = resolve;
  });
  return { promise, open: () => control.open() };
};

export const countKind = (outcomes: ReadonlyArray<{ readonly kind: string }>, kind: string): number =>
  outcomes.filter((outcome) => outcome.kind === kind).length;
