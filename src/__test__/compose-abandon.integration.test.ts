import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  abandon,
  disableClone,
  invalidate,
  newRepository,
  readRecord,
  sandbox,
  start,
  stringField,
  transactionsDir,
  write,
} from '#__test__/compose-review.harness.ts';

afterAll(() => sandbox.cleanup());

const ACTOR = 'maintainer';

const reviewing = async () => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  const created = await start(worktree, { consent: 'granted' });
  return {
    worktree,
    lineage: stringField(created, 'lineage_id'),
    revision: stringField(created, 'revision'),
  };
};

const targetOf = (worktree: string, lineage: string): string => {
  const record = readRecord(worktree, lineage);
  const state = typeof record === 'object' && record !== null ? Reflect.get(record, 'state') : undefined;
  const target = typeof state === 'object' && state !== null ? Reflect.get(state, 'target') : undefined;
  const identity = typeof target === 'object' && target !== null ? Reflect.get(target, 'identity') : undefined;
  if (typeof identity !== 'string') {
    throw new TypeError('expected a target identity');
  }
  return identity;
};

const bindingOf = (worktree: string, lineage: string, revision: string): string =>
  [
    'rdd.review-abandon-authorization/v2',
    `lineage=${lineage}`,
    `revision=${revision}`,
    `snapshot_identity=${targetOf(worktree, lineage)}`,
    'reason=operator_disposition',
    'captured_lens_results=',
    'findings_present=false',
    `actor=${ACTOR}`,
  ].join('\n');

const request = (worktree: string, lineage: string, revision: string) => ({
  lineage,
  expectedRevision: revision,
  reason: 'operator_disposition',
  actor: ACTOR,
  maintainerAuthorization: bindingOf(worktree, lineage, revision),
});

const terminalPath = (worktree: string, lineage: string): string =>
  join(transactionsDir(worktree), 'abandoned', 'v1', `${lineage}.json`);

const lineageDir = (worktree: string, lineage: string): string => join(transactionsDir(worktree), 'v2', lineage);

describe('abandon over a real repository', () => {
  it('discards a pristine reviewing lineage, leaves the minimal terminal record and frees the target', async () => {
    const { worktree, lineage, revision } = await reviewing();
    const target = targetOf(worktree, lineage);

    const outcome = await abandon(worktree, request(worktree, lineage, revision));

    expect(outcome).toMatchObject({
      kind: 'abandoned',
      wire: { action: 'abandoned', lineage_id: lineage, reason: 'operator_disposition', authority: 'discarded' },
    });
    expect(existsSync(lineageDir(worktree, lineage))).toBe(false);
    expect(JSON.parse(readFileSync(terminalPath(worktree, lineage), 'utf8'))).toMatchObject({
      schema: 'rdd.review-abandoned-record/v1',
      lineage,
      reason: 'operator_disposition',
      actor: ACTOR,
      status: 'reviewing',
      targetIdentity: target,
    });
    const fresh = await start(worktree, { consent: 'granted' });
    expect(fresh).toMatchObject({ action: 'created', state: 'reviewing' });
    expect(readRecord(worktree, stringField(fresh, 'lineage_id'))).toMatchObject({ state: { status: 'reviewing' } });
  });

  it('abandons an invalidated lineage, the exit START refuses with manual intervention', async () => {
    const { worktree, lineage, revision } = await reviewing();
    const invalidated = await invalidate(worktree, { lineage, expectedRevision: revision, reason: 'wrong target' });
    expect(invalidated.kind).toBe('invalidated');
    const next = invalidated.kind === 'invalidated' ? invalidated.wire.store_revision : '';
    await expect(start(worktree, { consent: 'granted' })).resolves.toMatchObject({
      reason_code: 'manual_intervention_required',
    });

    await expect(abandon(worktree, request(worktree, lineage, next))).resolves.toMatchObject({ kind: 'abandoned' });

    expect(JSON.parse(readFileSync(terminalPath(worktree, lineage), 'utf8'))).toMatchObject({ status: 'invalidated' });
    const fresh = await start(worktree, { consent: 'granted' });
    expect(fresh).toMatchObject({ action: 'created', state: 'reviewing' });
  });
});

describe('abandon refusals over a real repository', () => {
  it('refuses a wrong binding with the expected one and changes nothing', async () => {
    const { worktree, lineage, revision } = await reviewing();
    const before = readRecord(worktree, lineage);
    const expected = bindingOf(worktree, lineage, revision);

    await expect(
      abandon(worktree, { ...request(worktree, lineage, revision), maintainerAuthorization: `${expected}\n` }),
    ).resolves.toEqual({ kind: 'refused', reason: 'authorization_mismatch', binding: expected });
    await expect(
      abandon(worktree, { ...request(worktree, lineage, revision), reason: 'retired_schema' }),
    ).resolves.toMatchObject({ kind: 'refused', reason: 'authorization_mismatch' });

    expect(readRecord(worktree, lineage)).toEqual(before);
    expect(existsSync(join(transactionsDir(worktree), 'abandoned'))).toBe(false);
  });

  it('refuses a stale revision and an unknown lineage', async () => {
    const { worktree, lineage, revision } = await reviewing();
    const stale = `sha256:${'0'.repeat(64)}`;

    await expect(abandon(worktree, request(worktree, lineage, stale))).resolves.toEqual({
      kind: 'refused',
      reason: 'revision_stale',
    });
    await expect(
      abandon(worktree, { ...request(worktree, lineage, revision), lineage: 'review-unknown' }),
    ).resolves.toEqual({
      kind: 'refused',
      reason: 'authority_absent',
    });
    expect(existsSync(lineageDir(worktree, lineage))).toBe(true);
  });
});

describe('abandon boundaries over a real repository', () => {
  it('works while the clone switch is off', async () => {
    const { worktree, lineage, revision } = await reviewing();
    await disableClone(worktree);

    await expect(abandon(worktree, request(worktree, lineage, revision))).resolves.toMatchObject({
      kind: 'abandoned',
    });
    expect(existsSync(lineageDir(worktree, lineage))).toBe(false);
  });

  it('lets exactly one of two concurrent abandons win', async () => {
    const { worktree, lineage, revision } = await reviewing();

    const outcomes = await Promise.all([
      abandon(worktree, request(worktree, lineage, revision)),
      abandon(worktree, request(worktree, lineage, revision)),
    ]);

    expect(outcomes.map((outcome) => (outcome.kind === 'abandoned' ? 'abandoned' : outcome.reason)).sort()).toEqual([
      'abandoned',
      'authority_absent',
    ]);
  });
});
