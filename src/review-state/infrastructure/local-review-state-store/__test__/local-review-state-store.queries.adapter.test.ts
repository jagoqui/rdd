import { legalTransition } from '#review-state/domain/review-state/legal-transition/legal-transition.ts';
import { sameBinding } from '#review-state/domain/review-state/same-binding/same-binding.ts';
import { sameFrozenReviewer } from '#review-state/domain/review-state/same-frozen-reviewer/same-frozen-reviewer.ts';
import { ReviewStateCorrupt } from '#review-state/domain/review-state-corrupt/review-state-corrupt.error.ts';
import { ReviewStateImmutable } from '#review-state/domain/review-state-immutable/review-state-immutable.error.ts';
import { ReviewStateTransitionIllegal } from '#review-state/domain/review-state-transition-illegal/review-state-transition-illegal.error.ts';
import {
  DIR,
  mockSiblings,
  NOW,
  path,
  record,
  request,
  state,
  store,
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

describe('local review state store: read', () => {
  beforeEach(mockSiblings);

  it('returns the stored record without taking the lock', async () => {
    const existing = record(state());
    const { lock, store: target } = store([existing]);

    await expect(target.read(existing.state.lineage)).resolves.toEqual(existing);
    expect(lock.withLock).not.toHaveBeenCalled();
  });

  it('returns undefined for an unknown lineage', async () => {
    const { store: target } = store([]);

    await expect(target.read('review-none')).resolves.toBeUndefined();
  });

  it('returns undefined for an invalid lineage without touching the disk', async () => {
    const { fs, store: target } = store([]);

    await expect(target.read('../escape')).resolves.toBeUndefined();
    expect(fs.readFileIfExists).not.toHaveBeenCalled();
  });

  it('fails closed on a record that cannot be decoded', async () => {
    const { store: target } = store([], { files: { [path('review-bad')]: 'garbage' } });

    await expect(target.read('review-bad')).rejects.toBeInstanceOf(ReviewStateCorrupt);
  });
});

describe('local review state store: findActive', () => {
  beforeEach(mockSiblings);

  const input = { worktree: request.worktree, targetIdentity: request.target.identity };

  it('finds the active record of the worktree and target', async () => {
    const active = record(state({ lineage: 'review-active' }));
    const { store: target } = store([record(state({ lineage: 'review-done', status: 'approved' })), active]);

    await expect(target.findActive(input)).resolves.toEqual(active);
  });

  it('returns undefined when nothing is active, including without a v2 directory', async () => {
    const { store: target } = store([record(state({ status: 'approved' }))]);
    const empty = createLocalReviewStateStore({
      fs: createRepositoryFsMock(),
      lock: { withLock: (operation) => operation() },
      reviewTransactionsDir: DIR,
      clock: { now: () => NOW },
    });

    await expect(target.findActive(input)).resolves.toBeUndefined();
    await expect(empty.findActive(input)).resolves.toBeUndefined();
  });
});

describe('local review state store: replace', () => {
  beforeEach(mockSiblings);

  const current = record(state(), 'sha256:current');
  const next = state({ status: 'approved' });

  it('replaces under the lock when the expected revision matches', async () => {
    const { fs, lock, store: target } = store([current]);

    const outcome = await target.replace(current.state.lineage, 'sha256:current', next);

    expect(lock.withLock).toHaveBeenCalledTimes(1);
    expect(outcome).toEqual({ kind: 'replaced', record: record(next, 'sha256:created') });
    expect(sameBinding).toHaveBeenCalledWith(current.state, next);
    expect(legalTransition).toHaveBeenCalledWith('reviewing', 'approved');
    expect(fs.writeFileAtomic).toHaveBeenCalledWith(path(current.state.lineage), new TextEncoder().encode('encoded'));
  });

  it('reports the current revision when the expected one is stale and writes nothing', async () => {
    const { fs, store: target } = store([current]);

    await expect(target.replace(current.state.lineage, 'sha256:old', next)).resolves.toEqual({
      kind: 'stale',
      revision: 'sha256:current',
    });
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('reports a missing lineage and an invalid one', async () => {
    const { store: target } = store([]);

    await expect(target.replace('review-none', 'sha256:x', next)).resolves.toEqual({ kind: 'missing' });
    await expect(target.replace('../x', 'sha256:x', next)).resolves.toEqual({ kind: 'missing' });
  });

  it('refuses to change or drop the frozen reviewer backend, which the binding comparison ignores', async () => {
    const { fs, store: target } = store([current]);
    vi.mocked(sameFrozenReviewer).mockReturnValue(false);

    await expect(target.replace(current.state.lineage, 'sha256:current', next)).rejects.toBeInstanceOf(
      ReviewStateImmutable,
    );
    expect(sameFrozenReviewer).toHaveBeenCalledWith(current.state, next);
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('refuses an illegal status transition with a typed error and writes nothing', async () => {
    const { fs, store: target } = store([current]);
    vi.mocked(legalTransition).mockReturnValue(false);

    await expect(target.replace(current.state.lineage, 'sha256:current', next)).rejects.toEqual(
      new ReviewStateTransitionIllegal(current.state.lineage, 'reviewing', 'approved'),
    );
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('checks the transition only after the immutable fields', async () => {
    const { store: target } = store([current]);
    vi.mocked(legalTransition).mockReturnValue(false);

    await expect(
      target.replace(current.state.lineage, 'sha256:current', state({ worktree: '/other' })),
    ).rejects.toBeInstanceOf(ReviewStateImmutable);
  });

  it.each([
    ['a changed binding', state({ worktree: '/other' })],
    ['a changed creation time', state({ createdAt: '2030-01-01T00:00:00.000Z' })],
  ])('refuses %s', async (_label, changed) => {
    const { fs, store: target } = store([current]);

    await expect(target.replace(current.state.lineage, 'sha256:current', changed)).rejects.toBeInstanceOf(
      ReviewStateImmutable,
    );
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });
});
