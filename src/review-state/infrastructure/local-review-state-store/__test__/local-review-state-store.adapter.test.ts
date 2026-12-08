import { join } from 'node:path';

import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import { InvalidLineageId } from '#review-state/domain/lineage-id/invalid-lineage-id/invalid-lineage-id.error.ts';
import { isValidLineageId } from '#review-state/domain/lineage-id/is-valid-lineage-id/is-valid-lineage-id.ts';
import { createRecord } from '#review-state/domain/review-state/create-record/create-record.ts';
import { ReviewStateCorrupt } from '#review-state/domain/review-state-corrupt/review-state-corrupt.error.ts';
import {
  DIR,
  mockSiblings,
  NOW,
  path,
  record,
  request,
  state,
  store,
  V2,
} from '#review-state/infrastructure/local-review-state-store/__test__/local-review-state-store.harness.ts';
import { createLocalReviewStateStore } from '#review-state/infrastructure/local-review-state-store/local-review-state-store.adapter.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#review-state/domain/lineage-id/is-valid-lineage-id/is-valid-lineage-id.ts');
vi.mock('#review-state/domain/review-state/create-record/create-record.ts');
vi.mock('#review-state/domain/review-state/decode-record/decode-record.ts');
vi.mock('#review-state/domain/review-state/encode-record/encode-record.ts');
vi.mock('#review-state/domain/review-state/legal-transition/legal-transition.ts');
vi.mock('#review-state/domain/review-state/same-binding/same-binding.ts');
vi.mock('#review-state/domain/review-state/same-frozen-reviewer/same-frozen-reviewer.ts');

describe('local review state store: createOrReplayStart', () => {
  beforeEach(mockSiblings);

  it('creates the first record under the lock, stamping createdAt from the clock', async () => {
    const { fs, lock, store: target } = store([]);

    const outcome = await target.createOrReplayStart(request);

    expect(lock.withLock).toHaveBeenCalledTimes(1);
    expect(outcome).toEqual({
      kind: 'created',
      record: record(state({ createdAt: NOW.toISOString() }), 'sha256:created'),
    });
    expect(createRecord).toHaveBeenCalledWith(state({ createdAt: NOW.toISOString() }));
    expect(fs.mkdir).toHaveBeenCalledWith(join(V2, request.lineage));
    expect(fs.writeFileAtomic).toHaveBeenCalledWith(path(request.lineage), new TextEncoder().encode('encoded'));
  });

  it('creates the first record when the v2 directory does not exist yet', async () => {
    const fs = createRepositoryFsMock();
    const lock: StoreLock = { withLock: vi.fn((operation) => operation()) };
    const target = createLocalReviewStateStore({ fs, lock, reviewTransactionsDir: DIR, clock: { now: () => NOW } });

    await expect(target.createOrReplayStart(request)).resolves.toMatchObject({ kind: 'created' });
    expect(fs.readdir).not.toHaveBeenCalled();
  });

  it('replays an exact binding without writing', async () => {
    const existing = record(state({ createdAt: '2026-01-01T00:00:00.000Z' }));
    const { fs, store: target } = store([existing]);

    await expect(target.createOrReplayStart(request)).resolves.toEqual({ kind: 'replayed', record: existing });
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('reports the lineage as occupied when it exists with another binding', async () => {
    const { fs, store: target } = store([record(state({ worktree: '/other' }))]);

    await expect(target.createOrReplayStart(request)).resolves.toEqual({
      kind: 'occupied',
      lineage: request.lineage,
    });
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it.each(['reviewing', 'correction_required', 'validating'] as const)(
    'reports another lineage with status %s on the same worktree and target as occupied',
    async (status) => {
      const other = record(state({ lineage: 'review-other', status }));
      const { fs, store: target } = store([other]);

      await expect(target.createOrReplayStart(request)).resolves.toEqual({
        kind: 'occupied',
        lineage: 'review-other',
      });
      expect(fs.writeFileAtomic).not.toHaveBeenCalled();
    },
  );
});

describe('local review state store: other lineages and failures', () => {
  beforeEach(mockSiblings);

  it.each(['approved', 'escalated', 'invalidated'] as const)('ignores another lineage that is %s', async (status) => {
    const { store: target } = store([record(state({ lineage: 'review-other', status }))]);

    await expect(target.createOrReplayStart(request)).resolves.toMatchObject({ kind: 'created' });
  });

  it('ignores active lineages of another worktree or another target', async () => {
    const otherWorktree = record(state({ lineage: 'review-w', worktree: '/elsewhere' }));
    const otherTarget = record(
      state({ lineage: 'review-t', target: { ...state().target, identity: 'sha256:another' } }),
    );
    const { store: target } = store([otherWorktree, otherTarget]);

    await expect(target.createOrReplayStart(request)).resolves.toMatchObject({ kind: 'created' });
  });

  it('skips entries that are not lineages and lineage folders without a record', async () => {
    vi.mocked(isValidLineageId).mockImplementation((value) => value !== 'LOCK' && value !== '.tmp');
    const { store: target } = store([], { directories: { [V2]: ['.tmp', 'review-empty'] } });

    await expect(target.createOrReplayStart(request)).resolves.toMatchObject({ kind: 'created' });
  });

  it('rejects a lineage that is not a canonical identifier', async () => {
    const { store: target } = store([]);

    await expect(target.createOrReplayStart({ ...request, lineage: '../x' })).rejects.toBeInstanceOf(InvalidLineageId);
  });

  it('refuses to overwrite a record that cannot be decoded', async () => {
    const { fs, store: target } = store([], { files: { [path(request.lineage)]: 'garbage' } });

    await expect(target.createOrReplayStart(request)).rejects.toBeInstanceOf(ReviewStateCorrupt);
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });
});
