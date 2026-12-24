import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  newRepository,
  readRecord,
  sandbox,
  start,
  stringField,
  transactionsDir,
  write,
} from '#__test__/compose-review.harness.ts';
import { run } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { createRecord } from '#review-state/domain/review-state/create-record/create-record.ts';
import { encodeRecord } from '#review-state/domain/review-state/encode-record/encode-record.ts';
import { parseReviewState } from '#review-state/domain/review-state/parse-review-state/parse-review-state.ts';
import type { ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

afterAll(() => sandbox.cleanup());

const role = (name: 'lens' | 'refuter', lens: 'risk' | 'reliability' | undefined, order: number) => ({
  role: name,
  ...(lens === undefined ? {} : { lens }),
  order,
  subjectHash: `sha256:${String(order).repeat(64)}`,
  artifactDigest: `sha256:${String(order + 3).repeat(64)}`,
  resultHash: `sha256:${String(order + 6).repeat(64)}`,
  value: { findings: [] },
});

const recordPath = (worktree: string, lineage: string): string =>
  join(transactionsDir(worktree), 'v2', lineage, 'review-state.json');

// A started lineage moved to `correction_required` with two admitted lens results and their refuter, as a capture would.
const captured = async (status: ReviewState['status'] = 'correction_required') => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  const created = await start(worktree, { consent: 'granted' });
  const lineage = stringField(created, 'lineage_id');
  const parsed = parseReviewState(Reflect.get(new Object(readRecord(worktree, lineage)), 'state'));
  if (parsed === undefined) {
    throw new TypeError('expected a started state');
  }
  const state: ReviewState = {
    ...parsed,
    status,
    lenses: ['risk', 'reliability'],
    capture: {
      phaseEpoch: 0,
      admittedRoles: [role('lens', 'risk', 0), role('lens', 'reliability', 1), role('refuter', undefined, 2)],
      fixFindingIds: ['finding-1'],
      validatorAttempts: [],
      unachievable: [],
    },
  };
  const record = createRecord(state);
  // The store keeps a record read-only, so the replacement removes it first.
  rmSync(recordPath(worktree, lineage));
  writeFileSync(recordPath(worktree, lineage), encodeRecord(record));
  return { worktree, lineage, revision: record.revision, target: state.target.identity };
};

const reopen = (
  { worktree, lineage, revision, target }: Awaited<ReturnType<typeof captured>>,
  extra: ReadonlyArray<string>,
) =>
  run(worktree, [
    'reopen-results',
    `--lineage=${lineage}`,
    `--expected-revision=${revision}`,
    `--target=${target}`,
    '--reason=reviewers saw the wrong input',
    '--actor=maintainer',
    '--quarantine-lens=reliability',
    ...extra,
  ]);

const authorizationOf = async (fixture: Awaited<ReturnType<typeof captured>>): Promise<string> => {
  const preview = await reopen(fixture, ['--prepare']);
  return stringField(Reflect.get(new Object(preview.body), 'plan'), 'required_maintainer_authorization');
};

describe('reopen-results over a real repository', () => {
  it('previews the authorization without touching the record, then reopens on the same frozen target', async () => {
    const fixture = await captured();
    const before = readFileSync(recordPath(fixture.worktree, fixture.lineage), 'utf8');

    const authorization = await authorizationOf(fixture);

    expect(readFileSync(recordPath(fixture.worktree, fixture.lineage), 'utf8')).toBe(before);
    const applied = await reopen(fixture, [`--maintainer-authorization=${authorization}`]);
    expect(applied).toMatchObject({
      isError: false,
      body: {
        schema: 'rdd.review-result-reopened/v1',
        operation: 'review/reopen-results',
        prepared: false,
        record: {
          lineage_id: fixture.lineage,
          previous_revision: fixture.revision,
          state: 'reviewing',
          replayed: false,
        },
      },
    });
    const next = Reflect.get(new Object(readRecord(fixture.worktree, fixture.lineage)), 'state');
    expect(next).toMatchObject({
      status: 'reviewing',
      target: { identity: fixture.target },
      lenses: ['risk', 'reliability'],
      capture: { phaseEpoch: 1, fixFindingIds: [] },
      resultReopens: [{ previousRevision: fixture.revision, actor: 'maintainer', quarantineLenses: ['reliability'] }],
    });
    expect(Reflect.get(new Object(next), 'capture').admittedRoles).toHaveLength(1);
  });

  it('answers an exact repeat as replayed and changes nothing', async () => {
    const fixture = await captured();
    const flags = [`--maintainer-authorization=${await authorizationOf(fixture)}`];
    await reopen(fixture, flags);
    const after = readFileSync(recordPath(fixture.worktree, fixture.lineage), 'utf8');

    const repeat = await reopen(fixture, flags);

    expect(repeat).toMatchObject({ isError: false, body: { record: { replayed: true } } });
    expect(readFileSync(recordPath(fixture.worktree, fixture.lineage), 'utf8')).toBe(after);
  });

  it('refuses a forged authorization and leaves the record as it was', async () => {
    const fixture = await captured();
    const before = readFileSync(recordPath(fixture.worktree, fixture.lineage), 'utf8');

    const result = await reopen(fixture, ['--maintainer-authorization=forged']);

    expect(result).toMatchObject({ isError: true, body: { code: 'authorization_mismatch' } });
    expect(readFileSync(recordPath(fixture.worktree, fixture.lineage), 'utf8')).toBe(before);
  });
});

describe('reopen-results refusals over a real repository', () => {
  it('refuses a review that is not waiting on a correction, and a lens it never admitted', async () => {
    const reviewing = await captured('reviewing');
    const approved = await captured('approved');
    const fixture = await captured();

    await expect(reopen(reviewing, ['--prepare'])).resolves.toMatchObject({ body: { code: 'state_ineligible' } });
    await expect(reopen(approved, ['--prepare'])).resolves.toMatchObject({ body: { code: 'state_ineligible' } });
    await expect(
      run(fixture.worktree, [
        'reopen-results',
        `--lineage=${fixture.lineage}`,
        `--expected-revision=${fixture.revision}`,
        `--target=${fixture.target}`,
        '--reason=wrong input',
        '--actor=maintainer',
        '--quarantine-lens=readability',
        '--prepare',
      ]),
    ).resolves.toMatchObject({ body: { code: 'lens_not_admitted' } });
  });

  it('refuses a stale revision, another target and a malformed request', async () => {
    const fixture = await captured();
    const stale = { ...fixture, revision: `sha256:${'0'.repeat(64)}` };
    const elsewhere = { ...fixture, target: `sha256:${'1'.repeat(64)}` };

    await expect(reopen(stale, ['--prepare'])).resolves.toMatchObject({ body: { code: 'revision_stale' } });
    await expect(reopen(elsewhere, ['--prepare'])).resolves.toMatchObject({ body: { code: 'target_mismatch' } });
    await expect(reopen(fixture, [])).resolves.toMatchObject({ body: { code: 'request_invalid' } });
  });
});
