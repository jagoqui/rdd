import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  countKind,
  newStore,
  requestFor,
  sandbox,
  startOnce,
} from '#review-state/__test__/review-state-store.harness.ts';

afterAll(() => sandbox.cleanup());

describe('review state store on the real filesystem: compare-and-set', () => {
  it('replaces on the expected revision, reports stale after it, and missing for an unknown lineage', async () => {
    const { store } = newStore();
    const request = requestFor();
    const created = await startOnce(store, request);
    const next = { ...created.state, status: 'approved' as const, acknowledgementToken: 'tok' };

    const replaced = await store.replace(request.lineage, created.revision, next);

    expect(replaced).toMatchObject({ kind: 'replaced', record: { state: { status: 'approved' } } });
    const current = replaced.kind === 'replaced' ? replaced.record.revision : '';
    await expect(store.replace(request.lineage, created.revision, next)).resolves.toEqual({
      kind: 'stale',
      revision: current,
    });
    await expect(store.replace('review-unknown', created.revision, next)).resolves.toEqual({ kind: 'missing' });
    await expect(store.read(request.lineage)).resolves.toMatchObject({ revision: current });
  });

  it('refuses to change an immutable field', async () => {
    const { store } = newStore();
    const request = requestFor();
    const created = await startOnce(store, request);

    await expect(
      store.replace(request.lineage, created.revision, { ...created.state, tier: 'high' }),
    ).rejects.toMatchObject({ code: 'review_state_immutable' });
  });

  it('refuses to change or drop the frozen reviewer backend of a record', async () => {
    const { store } = newStore();
    const reviewer = {
      baseUrl: 'https://api.example.com/v1',
      temperature: 0,
      roles: { lens: { model: 'a' }, refuter: { model: 'a' }, validator: { model: 'a' } },
    };
    const request = { ...requestFor(), reviewer };
    const created = await startOnce(store, request);
    const { reviewer: _dropped, ...withoutReviewer } = created.state;

    await expect(
      store.replace(request.lineage, created.revision, {
        ...created.state,
        reviewer: { ...reviewer, baseUrl: 'https://other.example/v1' },
      }),
    ).rejects.toMatchObject({ code: 'review_state_immutable' });
    await expect(store.replace(request.lineage, created.revision, withoutReviewer)).rejects.toMatchObject({
      code: 'review_state_immutable',
    });
    await expect(store.read(request.lineage)).resolves.toMatchObject({ state: { reviewer } });
  });

  it('lets exactly one of many concurrent replaces with the same expected revision win', async () => {
    const { dir, store } = newStore();
    const request = requestFor();
    const created = await startOnce(store, request);
    const attempt = (index: number) =>
      store.replace(request.lineage, created.revision, {
        ...created.state,
        status: 'approved',
        acknowledgementToken: `token-${index}`,
      });

    const outcomes = await Promise.all(Array.from({ length: 20 }, (_, index) => attempt(index)));

    expect(countKind(outcomes, 'replaced')).toBe(1);
    expect(countKind(outcomes, 'stale')).toBe(19);
    expect(readdirSync(join(dir, 'v2', request.lineage))).toEqual(['review-state.json']);
  });
});
