import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { newStore, requestFor, sandbox, startOnce } from '#review-state/__test__/review-state-store.harness.ts';

afterAll(() => sandbox.cleanup());

describe('review state store on the real filesystem: discard', () => {
  it('removes the whole lineage directory once the pre-removal step accepts it', async () => {
    const { dir, store } = newStore();
    const created = await startOnce(store, requestFor());
    const seen: Array<string> = [];

    const outcome = await store.discard(created.state.lineage, created.revision, async (record) => {
      seen.push(record.revision);
      return undefined;
    });

    expect(outcome).toEqual({ kind: 'discarded', record: created });
    expect(seen).toEqual([created.revision]);
    expect(existsSync(join(dir, 'v2', created.state.lineage))).toBe(false);
    await expect(store.read(created.state.lineage)).resolves.toBeUndefined();
  });

  it('keeps the lineage when the pre-removal step refuses or throws', async () => {
    const { dir, store } = newStore();
    const created = await startOnce(store, requestFor());

    await expect(store.discard(created.state.lineage, created.revision, async () => 'not_burnable')).resolves.toEqual({
      kind: 'refused',
      refusal: 'not_burnable',
    });
    await expect(
      store.discard(created.state.lineage, created.revision, async () => {
        throw new Error('fact could not be published');
      }),
    ).rejects.toThrow('fact could not be published');

    expect(existsSync(join(dir, 'v2', created.state.lineage))).toBe(true);
    await expect(store.read(created.state.lineage)).resolves.toEqual(created);
  });

  it('reports stale without running the pre-removal step and missing for unknown or malformed lineages', async () => {
    const { store } = newStore();
    const created = await startOnce(store, requestFor());
    const beforeRemoval = vi.fn(async () => undefined);

    await expect(store.discard(created.state.lineage, `sha256:${'0'.repeat(64)}`, beforeRemoval)).resolves.toEqual({
      kind: 'stale',
      revision: created.revision,
    });
    await expect(store.discard('review-unknown', created.revision, beforeRemoval)).resolves.toEqual({
      kind: 'missing',
    });
    await expect(store.discard('../escape', created.revision, beforeRemoval)).resolves.toEqual({ kind: 'missing' });

    expect(beforeRemoval).not.toHaveBeenCalled();
    await expect(store.read(created.state.lineage)).resolves.toEqual(created);
  });

  it('lets exactly one of two concurrent discards remove the lineage', async () => {
    const { store } = newStore();
    const created = await startOnce(store, requestFor());
    const discard = () => store.discard(created.state.lineage, created.revision, async () => undefined);

    const outcomes = await Promise.all([discard(), discard()]);

    expect(outcomes.map(({ kind }) => kind).sort()).toEqual(['discarded', 'missing']);
  });
});
