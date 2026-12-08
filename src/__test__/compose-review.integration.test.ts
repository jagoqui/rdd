import { existsSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';

import {
  argumentValue,
  newRepository,
  preflight,
  readRecord,
  sandbox,
  start,
  stringField,
  transactionsDir,
  write,
} from '#__test__/compose-review.harness.ts';

afterAll(() => sandbox.cleanup());

const changeSource = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');

describe('START over a real repository: passive candidates', () => {
  it('closes a documentation change as approved with a token and a record on disk', async () => {
    const worktree = newRepository();
    write(worktree, 'docs/readme.md', '# readme\nmore\n');

    const wire = await start(worktree);

    expect(wire).toMatchObject({
      action: 'closed',
      state: 'approved',
      risk_level: 'passive',
      selected_lenses: [],
      consent_channel: 'none',
      acknowledgement: { operation: 'review.acknowledge-approved' },
    });
    expect(readRecord(worktree, stringField(wire, 'lineage_id'))).toMatchObject({
      state: { status: 'approved', tier: 'passive', consentChannel: 'none' },
    });
  });

  it('answers the same acknowledgement for an exact repeat', async () => {
    const worktree = newRepository();
    write(worktree, 'docs/readme.md', '# readme\nmore\n');

    await expect(start(worktree)).resolves.toEqual(await start(worktree));
  });
});

describe('START over a real repository: consent', () => {
  it('asks for consent on a medium change and creates no review-transactions directory', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    await expect(start(worktree, { locale: 'es' })).resolves.toMatchObject({
      action: 'consent_required',
      risk_level: 'medium',
      locale: 'es',
    });
    expect(existsSync(transactionsDir(worktree))).toBe(false);
  });

  it('persists nothing when the consent is declined', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    await expect(start(worktree, { consent: 'declined' })).resolves.toMatchObject({
      action: 'declined',
      risk_level: 'medium',
    });
    expect(existsSync(transactionsDir(worktree))).toBe(false);
  });

  it('creates the reviewing record on granted consent and replays an exact repeat', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    const created = await start(worktree, { consent: 'granted', agent: 'claude-code' });
    const replayed = await start(worktree, { consent: 'granted', agent: 'claude-code' });

    expect(created).toMatchObject({ action: 'created', state: 'reviewing', selected_lenses: ['review-reliability'] });
    expect(replayed).toMatchObject({ action: 'replayed' });
    expect(stringField(replayed, 'lineage_id')).toBe(stringField(created, 'lineage_id'));
    expect(stringField(replayed, 'revision')).toBe(stringField(created, 'revision'));
    expect(readRecord(worktree, stringField(created, 'lineage_id'))).toMatchObject({
      state: { status: 'reviewing', consentChannel: 'relay', agent: 'claude-code' },
    });
  });

  it('accepts the target evidence of the START invocation that the preflight answered', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const status = await preflight(worktree, { agent: 'claude-code' });

    const evidence = argumentValue(status, 'target-evidence');

    expect(evidence).toMatch(/^v1:current-changes:/u);
    await expect(start(worktree, { agent: 'claude-code', targetEvidence: evidence })).resolves.toMatchObject({
      action: 'consent_required',
    });
  });
});

describe('START over a real repository: binding and escalation', () => {
  it('yields one created and one replayed for a concurrent double START', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    const answers = await Promise.all([
      start(worktree, { consent: 'granted' }),
      start(worktree, { consent: 'granted' }),
    ]);

    expect(answers.map(({ action }) => action).sort()).toEqual(['created', 'replayed']);
    expect(stringField(answers[0] ?? {}, 'lineage_id')).toBe(stringField(answers[1] ?? {}, 'lineage_id'));
  });

  it('stops with the existing lineage when the same target is started with other lenses', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const created = await start(worktree, { consent: 'granted' });

    await expect(
      start(worktree, { consent: 'granted', lenses: ['risk'], lensesReason: 'touches the guard' }),
    ).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'transaction_already_bound',
      lineage_id: stringField(created, 'lineage_id'),
    });
  });

  it('raises a medium change to high with the four lenses through an escalation', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const escalation = { escalateItem: 2, escalateReason: 'touches a guard' };

    await expect(start(worktree, escalation)).resolves.toMatchObject({ risk_level: 'high' });
    await expect(start(worktree, { ...escalation, consent: 'granted' })).resolves.toMatchObject({
      action: 'created',
      risk_level: 'high',
      selected_lenses: ['review-risk', 'review-resilience', 'review-readability', 'review-reliability'],
      escalation: { item: 2, id: 'security' },
    });
  });
});

describe('START over a real repository: the worktree path', () => {
  const linkTo = (worktree: string): string => {
    const link = join(sandbox.makeTempDir('rdd-link-'), 'link');
    symlinkSync(worktree, link);
    return link;
  };

  it('binds a checkout reached through a symlink to the same transaction', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const created = await start(worktree, { consent: 'granted' });

    await expect(start(linkTo(worktree), { consent: 'granted' })).resolves.toMatchObject({
      action: 'replayed',
      lineage_id: stringField(created, 'lineage_id'),
    });
  });

  it('starts through a symlink first and replays through the real path', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const created = await start(linkTo(worktree), { consent: 'granted' });

    await expect(start(worktree, { consent: 'granted' })).resolves.toMatchObject({
      action: 'replayed',
      lineage_id: stringField(created, 'lineage_id'),
    });
  });

  it('still fails closed for a path that does not exist', async () => {
    const missing = join(sandbox.makeTempDir('rdd-missing-'), 'nothing-here');

    await expect(start(missing)).rejects.toThrow('is not the root of a git worktree');
  });
});
