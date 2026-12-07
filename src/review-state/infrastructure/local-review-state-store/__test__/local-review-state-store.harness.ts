import { join } from 'node:path';

import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import { isValidLineageId } from '#review-state/domain/lineage-id/is-valid-lineage-id/is-valid-lineage-id.ts';
import { createRecord } from '#review-state/domain/review-state/create-record/create-record.ts';
import { decodeRecord } from '#review-state/domain/review-state/decode-record/decode-record.ts';
import { encodeRecord } from '#review-state/domain/review-state/encode-record/encode-record.ts';
import { legalTransition } from '#review-state/domain/review-state/legal-transition/legal-transition.ts';
import { createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';
import type { ReviewRecord, ReviewState } from '#review-state/domain/review-state/review-state.model.ts';
import { sameBinding } from '#review-state/domain/review-state/same-binding/same-binding.ts';
import { sameFrozenReviewer } from '#review-state/domain/review-state/same-frozen-reviewer/same-frozen-reviewer.ts';
import { createLocalReviewStateStore } from '#review-state/infrastructure/local-review-state-store/local-review-state-store.adapter.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import type { InMemoryFsContent } from '#testing/mocks/in-memory-fs-content.model.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

export const DIR = '/git/rdd/review-transactions';
export const V2 = join(DIR, 'v2');
export const NOW = new Date('2026-12-06T12:00:00.000Z');
export const path = (lineage: string): string => join(V2, lineage, 'review-state.json');
export const state = (overrides: Partial<ReviewState> = {}): ReviewState => createReviewState(overrides);
export const record = (value: ReviewState, revision = `sha256:${value.lineage}`): ReviewRecord => ({
  schema: 'rdd.review-state-record/v2',
  revision,
  state: value,
});
const { schema: _schema, createdAt: _createdAt, ...startRequest } = state();
export const request = startRequest;

export const stored = new Map<string, ReviewRecord>();
export const store = (put: Array<ReviewRecord>, extra: InMemoryFsContent = {}) => {
  stored.clear();
  const files: Record<string, string> = {};
  for (const item of put) {
    stored.set(item.state.lineage, item);
    files[path(item.state.lineage)] = item.state.lineage;
  }
  const lineages = put.map((item) => item.state.lineage);
  const fs = createRepositoryFsMock({
    files: { ...files, ...extra.files },
    stats: { [V2]: createFileStat({ kind: 'directory' }) },
    directories: { [V2]: [...lineages, 'LOCK', ...(extra.directories?.[V2] ?? [])] },
  });
  const lock: StoreLock = { withLock: vi.fn((operation) => operation()) };
  return {
    fs,
    lock,
    store: createLocalReviewStateStore({ fs, lock, reviewTransactionsDir: DIR, clock: { now: () => NOW } }),
  };
};

export const mockSiblings = (): void => {
  vi.mocked(isValidLineageId).mockImplementation((value) => /^[a-z0-9-]+$/.test(value));
  vi.mocked(decodeRecord).mockImplementation((bytes) => stored.get(new TextDecoder().decode(bytes)));
  vi.mocked(createRecord).mockImplementation((value) => record(value, 'sha256:created'));
  vi.mocked(encodeRecord).mockReturnValue(new TextEncoder().encode('encoded'));
  vi.mocked(sameFrozenReviewer).mockReturnValue(true);
  vi.mocked(legalTransition).mockReturnValue(true);
  vi.mocked(sameBinding).mockImplementation(
    (left, right) => left.worktree === right.worktree && left.tier === right.tier,
  );
};
