import type { RecoveryProvenance } from '#review-state/domain/review-state/review-state.model.ts';
import {
  mockSiblings,
  path,
  record,
  request,
  state,
  store,
} from '#review-state/infrastructure/local-review-state-store/__test__/local-review-state-store.harness.ts';

vi.mock('#review-state/domain/lineage-id/is-valid-lineage-id/is-valid-lineage-id.ts');
vi.mock('#review-state/domain/review-state/create-record/create-record.ts');
vi.mock('#review-state/domain/review-state/decode-record/decode-record.ts');
vi.mock('#review-state/domain/review-state/encode-record/encode-record.ts');
vi.mock('#review-state/domain/review-state/legal-transition/legal-transition.ts');
vi.mock('#review-state/domain/review-state/same-binding/same-binding.ts');
vi.mock('#review-state/domain/review-state/same-frozen-reviewer/same-frozen-reviewer.ts');

const provenance = (predecessorLineage: string): RecoveryProvenance => ({
  predecessorLineage,
  predecessorRevision: 'sha256:pred',
  disposition: 'invalidated',
  reason: 'why',
  actor: 'maintainer',
  authorizationSha256: 'b'.repeat(64),
  recoveredAt: 'now',
});
const predecessor = record(state({ lineage: 'pred', status: 'invalidated' }), 'sha256:pred');
const successor = (overrides: { lineage?: string } = {}) => ({
  ...request,
  lineage: overrides.lineage ?? 'succ',
  recovery: provenance('pred'),
});

describe('local review state store: createSuccessor', () => {
  beforeEach(mockSiblings);

  it('creates the successor under one lock when the predecessor is at the expected revision', async () => {
    const { fs, lock, store: target } = store([predecessor]);

    const outcome = await target.createSuccessor(successor(), 'sha256:pred');

    expect(outcome).toMatchObject({ kind: 'created', record: { state: { lineage: 'succ' } } });
    expect(lock.withLock).toHaveBeenCalledTimes(1);
    expect(fs.writeFileAtomic).toHaveBeenCalledTimes(1);
    expect(fs.writeFileAtomic).toHaveBeenCalledWith(path('succ'), expect.anything());
  });

  it('never writes the predecessor record', async () => {
    const { fs, store: target } = store([predecessor]);

    await target.createSuccessor(successor(), 'sha256:pred');

    expect(fs.writeFileAtomic).not.toHaveBeenCalledWith(path('pred'), expect.anything());
  });

  it('reports a missing predecessor without writing', async () => {
    const { fs, store: target } = store([]);

    await expect(target.createSuccessor(successor(), 'sha256:pred')).resolves.toEqual({ kind: 'predecessor_missing' });
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('reports a predecessor that moved past the expected revision without writing', async () => {
    const { fs, store: target } = store([predecessor]);

    await expect(target.createSuccessor(successor(), 'sha256:old')).resolves.toEqual({
      kind: 'predecessor_stale',
      revision: 'sha256:pred',
    });
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('refuses a second successor for the same predecessor, naming the first one', async () => {
    const first = record(state({ lineage: 'first', recovery: provenance('pred') }));
    const { fs, store: target } = store([predecessor, first]);

    await expect(target.createSuccessor(successor(), 'sha256:pred')).resolves.toEqual({
      kind: 'already_recovered',
      lineage: 'first',
    });
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('replays an exact repeat of the same successor without writing', async () => {
    const existing = record(state({ lineage: 'succ', recovery: provenance('pred') }));
    const { fs, store: target } = store([predecessor, existing]);

    await expect(target.createSuccessor(successor(), 'sha256:pred')).resolves.toEqual({
      kind: 'replayed',
      record: existing,
    });
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('reports the successor id as occupied when another authority already holds it', async () => {
    const other = record(state({ lineage: 'succ', worktree: '/other' }));
    const { fs, store: target } = store([predecessor, other]);

    await expect(target.createSuccessor(successor(), 'sha256:pred')).resolves.toEqual({
      kind: 'occupied',
      lineage: 'succ',
    });
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });

  it('rejects a successor request that carries no recovery provenance', async () => {
    const { store: target } = store([predecessor]);

    await expect(target.createSuccessor({ ...request, lineage: 'succ' }, 'sha256:pred')).rejects.toThrow(
      'recovery provenance',
    );
  });
});
