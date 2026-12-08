import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  countKind,
  newStore,
  requestFor,
  sandbox,
  startOnce,
  WORKTREE,
} from '#review-state/__test__/review-state-store.harness.ts';

afterAll(() => sandbox.cleanup());

describe('review state store on the real filesystem: START', () => {
  it('creates the first record at v2/<lineage>/review-state.json with a verifiable revision', async () => {
    const { dir, store } = newStore();
    const request = requestFor();

    const record = await startOnce(store, request);

    const file = join(dir, 'v2', request.lineage, 'review-state.json');
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(record);
    expect(record).toMatchObject({
      revision: expect.stringMatching(/^sha256:[0-9a-f]{64}$/),
      state: { status: 'reviewing' },
    });
    await expect(store.read(request.lineage)).resolves.toEqual(record);
  });

  it('replays an exact START without touching the stored record', async () => {
    const { dir, store } = newStore();
    const request = requestFor();
    const record = await startOnce(store, request);
    const file = join(dir, 'v2', request.lineage, 'review-state.json');
    const before = readFileSync(file);

    await expect(store.createOrReplayStart(request)).resolves.toEqual({ kind: 'replayed', record });

    expect(readFileSync(file).equals(before)).toBe(true);
  });

  it('yields exactly one created and nineteen replayed for 20 concurrent identical STARTs', async () => {
    const { dir, store } = newStore();
    const request = requestFor();

    const outcomes = await Promise.all(Array.from({ length: 20 }, () => store.createOrReplayStart(request)));

    expect(countKind(outcomes, 'created')).toBe(1);
    expect(countKind(outcomes, 'replayed')).toBe(19);
    expect(readdirSync(join(dir, 'v2'))).toEqual([request.lineage]);
  });
});

describe('review state store on the real filesystem: occupied', () => {
  it('reports the active lineage as occupied for another lineage or binding on the same worktree and target', async () => {
    const { store } = newStore();
    const first = requestFor();
    await startOnce(store, first);
    const occupied = { kind: 'occupied', lineage: first.lineage };

    await expect(store.createOrReplayStart({ ...first, lineage: 'review-other' })).resolves.toEqual(occupied);
    await expect(store.createOrReplayStart({ ...first, tier: 'high' })).resolves.toEqual(occupied);
    await expect(
      store.findActive({ worktree: WORKTREE, targetIdentity: first.target.identity }),
    ).resolves.toMatchObject({ state: { lineage: first.lineage } });
  });

  it('does not treat an approved record as active and starts other targets independently', async () => {
    const { store } = newStore();
    const approved = requestFor('c', { status: 'approved', acknowledgementToken: 'tok' });
    await startOnce(store, approved);

    await expect(
      store.findActive({ worktree: WORKTREE, targetIdentity: approved.target.identity }),
    ).resolves.toBeUndefined();
    await expect(store.createOrReplayStart({ ...approved, lineage: 'review-second' })).resolves.toMatchObject({
      kind: 'created',
    });
    await expect(store.createOrReplayStart(requestFor('e'))).resolves.toMatchObject({ kind: 'created' });
  });
});
