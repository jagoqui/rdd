import {
  argumentValue,
  bound,
  disableClone,
  newRepository,
  preflight,
  sandbox,
  start,
  stringField,
  write,
  writeConsumptionFact,
} from '#__test__/compose-review.harness.ts';

afterAll(() => sandbox.cleanup());

const changeSource = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');

describe('STATUS over a real repository: preflight', () => {
  it('answers exactly one START invocation for the current candidate', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    await expect(preflight(worktree, { agent: 'claude-code', locale: 'es' })).resolves.toMatchObject({
      action: 'execute',
      reason_code: 'fresh_target_ready',
      target: { kind: 'current-changes' },
      next_transition: { operation: 'review.start', command: expect.stringContaining('--locale=es') },
    });
  });

  it('answers typed refusals for a clean tree, an unknown base ref and a passive lens selection', async () => {
    const worktree = newRepository();

    await expect(preflight(worktree)).resolves.toMatchObject({ action: 'refused', reason_code: 'no_pending_changes' });
    await expect(preflight(worktree, { baseRef: 'no-such-ref', committedOnly: true })).resolves.toMatchObject({
      reason_code: 'base_ref_unresolvable',
    });
    write(worktree, 'docs/readme.md', '# readme\nmore\n');
    await expect(preflight(worktree, { lenses: ['risk'], lensesReason: 'why' })).resolves.toMatchObject({
      reason_code: 'lenses_on_passive',
    });
  });

  it('echoes a committed range as base-diff START arguments', async () => {
    const worktree = newRepository();
    const baseRef = sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();
    changeSource(worktree);
    sandbox.commitAll(worktree, 'change');

    const status = await preflight(worktree, { baseRef, committedOnly: true });

    expect(status).toMatchObject({ target: { kind: 'base-diff', base_ref: baseRef } });
    expect(argumentValue(status, 'committed-only')).toBe('true');
    await expect(start(worktree, { baseRef, committedOnly: true, consent: 'granted' })).resolves.toMatchObject({
      action: 'created',
      target: { kind: 'base-diff', base_ref: baseRef },
    });
  });
});

describe('START and STATUS over a real repository: stops', () => {
  it('refuses a target evidence that went stale after a file was edited', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const evidence = argumentValue(await preflight(worktree), 'target-evidence');

    write(worktree, 'src/a.ts', 'export const a = 3;\n');

    await expect(start(worktree, { targetEvidence: evidence, consent: 'granted' })).resolves.toMatchObject({
      action: 'refused',
      reason_code: 'stale_target_identity',
    });
  });

  it('stops with target_already_acknowledged once the terminal consumption fact exists', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const status = await preflight(worktree);
    writeConsumptionFact(worktree, stringField(Reflect.get(status, 'target'), 'identity'));

    await expect(preflight(worktree)).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'target_already_acknowledged',
    });
    await expect(start(worktree, { consent: 'granted' })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'target_already_acknowledged',
    });
  });

  it('refuses START with rdd_disabled while the preflight STATUS keeps working', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    await disableClone(worktree);

    await expect(start(worktree, { consent: 'granted' })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'rdd_disabled',
      stop: { source: 'clone' },
    });
    await expect(preflight(worktree)).resolves.toMatchObject({ action: 'execute' });
  });
});

describe('bound STATUS over a real repository', () => {
  it('offers one capture input per selected lens on a reviewing record', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const created = await start(worktree, { consent: 'granted' });
    const binding = {
      lineage: argumentValue(created, 'lineage'),
      revision: argumentValue(created, 'revision'),
      target: argumentValue(created, 'target-evidence'),
    };

    const collected = await bound(worktree, binding);

    expect(collected).toMatchObject({
      action: 'collect',
      reason_code: 'reviewer_results_required',
      lineage_id: binding.lineage,
      inputs: [{ role: 'lens', order: 0, operation: 'review.capture-result' }],
    });
    await expect(
      bound(worktree, { ...binding, revision: String(Reflect.get(collected, 'revision')) }),
    ).resolves.toMatchObject({
      action: 'collect',
    });
    await expect(bound(worktree, { ...binding, revision: `sha256:${'0'.repeat(64)}` })).resolves.toMatchObject({
      reason_code: 'revision_stale',
    });
    await expect(bound(worktree, { lineage: 'review-unknown' })).resolves.toMatchObject({
      reason_code: 'lineage_unknown',
    });
  });

  it('answers a valid envelope for a malformed lineage without echoing it', async () => {
    const worktree = newRepository();

    const wire = await bound(worktree, { lineage: '../../etc/passwd' });

    expect(wire).toMatchObject({ action: 'stop', reason_code: 'lineage_unknown' });
    expect(wire).not.toHaveProperty('lineage_id');
  });

  it('reoffers the acknowledgement of an approved passive record', async () => {
    const worktree = newRepository();
    write(worktree, 'docs/readme.md', '# readme\nmore\n');
    const closed = await start(worktree);

    await expect(bound(worktree, { lineage: stringField(closed, 'lineage_id') })).resolves.toMatchObject({
      action: 'execute',
      reason_code: 'approved_acknowledgement_required',
      next_transition: { operation: 'review.acknowledge-approved' },
    });
  });
});
