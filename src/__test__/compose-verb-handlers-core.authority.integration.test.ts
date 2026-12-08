import { newRepository, readRecord, write } from '#__test__/compose-review.harness.ts';
import { run, sandbox, stringField, tokensOf } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

const ACTOR = 'maintainer';

const reviewing = async () => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  const created = (await run(worktree, ['start', '--consent=granted'])).body;
  return { worktree, lineage: stringField(created, 'lineage_id'), revision: stringField(created, 'revision') };
};

const approved = async () => {
  const worktree = newRepository();
  write(worktree, 'docs/readme.md', '# readme\nmore\n');
  const closed = (await run(worktree, ['start'])).body;
  const acknowledgement = Reflect.get(closed, 'acknowledgement');
  return {
    worktree,
    lineage: stringField(closed, 'lineage_id'),
    tokens: tokensOf({ next_transition: acknowledgement }),
  };
};

const bindingOf = (worktree: string, lineage: string, revision: string): string => {
  const record = readRecord(worktree, lineage);
  const state = typeof record === 'object' && record !== null ? Reflect.get(record, 'state') : undefined;
  const identity = stringField(Reflect.get(state ?? {}, 'target'), 'identity');
  return [
    'rdd.review-abandon-authorization/v2',
    `lineage=${lineage}`,
    `revision=${revision}`,
    `snapshot_identity=${identity}`,
    'reason=operator_disposition',
    'captured_lens_results=',
    'findings_present=false',
    `actor=${ACTOR}`,
  ].join('\n');
};

describe('acknowledge-approved verb over a real repository', () => {
  it('burns the approved authority from the tokens START rendered, then refuses a replay', async () => {
    const { worktree, lineage, tokens } = await approved();

    await expect(run(worktree, ['acknowledge-approved', ...tokens])).resolves.toMatchObject({
      isError: false,
      body: { schema: 'rdd.review-acknowledged/v1', lineage_id: lineage },
    });
    await expect(run(worktree, ['acknowledge-approved', ...tokens])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.acknowledge-approved', code: 'authority_absent', lineage_id: lineage },
    });
  });

  it('is not gated by the mode switch', async () => {
    const { worktree, tokens } = await approved();
    await run(worktree, ['mode', 'disable', '--scope=clone']);

    await expect(run(worktree, ['acknowledge-approved', ...tokens])).resolves.toMatchObject({ isError: false });
  });

  it('refuses a missing or malformed field with the field name and a wrong token with its typed code', async () => {
    const { worktree, tokens } = await approved();
    const without = tokens.filter((token) => !token.startsWith('--token='));
    const wrongToken = [...without, `--token=${'0'.repeat(64)}`];

    await expect(run(worktree, ['acknowledge-approved', ...without])).resolves.toMatchObject({
      isError: true,
      body: { code: 'request_invalid', message: expect.stringContaining('[token]') },
    });
    await expect(run(worktree, ['acknowledge-approved', ...wrongToken])).resolves.toMatchObject({
      isError: true,
      body: { code: 'token_mismatch' },
    });
    await expect(run(worktree, ['acknowledge-approved', ...tokens.slice(1)])).resolves.toMatchObject({
      isError: true,
      body: { code: 'request_invalid', message: expect.stringContaining('[lineage]') },
    });
  });
});

describe('validate verb', () => {
  it('reports a gate with RDD on and off, and refuses an unknown gate', async () => {
    const worktree = newRepository();

    await expect(run(worktree, ['validate', '--gate=pre-commit', '--json'])).resolves.toMatchObject({
      isError: false,
      body: { schema: 'rdd.review-gate-result/v1', context: { gate: 'pre-commit' }, delivery: 'unmanaged' },
    });
    await run(worktree, ['mode', 'disable', '--scope=clone']);
    await expect(run(worktree, ['validate', '--gate=pre-push'])).resolves.toMatchObject({
      isError: false,
      body: { delivery: 'disabled/unmanaged' },
    });
    await expect(run(worktree, ['validate', '--gate=nightly'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.validate', code: 'gate_invalid', message: expect.stringContaining('[gate]') },
    });
    await expect(run(worktree, ['validate'])).resolves.toMatchObject({ isError: true, body: { code: 'gate_invalid' } });
  });
});

describe('invalidate verb over a real repository', () => {
  it('invalidates a pristine record, then reports the stale revision', async () => {
    const { worktree, lineage, revision } = await reviewing();
    const command = ['invalidate', `--lineage=${lineage}`, `--expected-revision=${revision}`, '--reason=wrong target'];

    await expect(run(worktree, command)).resolves.toMatchObject({
      isError: false,
      body: { schema: 'rdd.review-invalidated/v1', lineage_id: lineage, state: 'invalidated' },
    });
    await expect(run(worktree, command)).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.invalidate', code: 'revision_stale', lineage_id: lineage },
    });
  });

  it('refuses an invalid field, an unknown lineage and a disabled mode', async () => {
    const { worktree, lineage, revision } = await reviewing();

    await expect(
      run(worktree, ['invalidate', `--lineage=${lineage}`, `--expected-revision=${revision}`]),
    ).resolves.toMatchObject({
      isError: true,
      body: { code: 'request_invalid', message: expect.stringContaining('[reason]') },
    });
    await expect(
      run(worktree, ['invalidate', '--lineage=review-unknown', `--expected-revision=${revision}`, '--reason=x']),
    ).resolves.toMatchObject({ isError: true, body: { code: 'authority_absent' } });
    await run(worktree, ['mode', 'disable', '--scope=clone']);
    await expect(
      run(worktree, ['invalidate', `--lineage=${lineage}`, `--expected-revision=${revision}`, '--reason=x']),
    ).resolves.toMatchObject({ isError: true, body: { code: 'rdd_disabled', next_action: 'stop' } });
  });
});

describe('abandon verb over a real repository', () => {
  const command = (lineage: string, revision: string, authorization: string): ReadonlyArray<string> => [
    'abandon',
    `--lineage=${lineage}`,
    `--expected-revision=${revision}`,
    '--reason=operator_disposition',
    `--actor=${ACTOR}`,
    `--maintainer-authorization=${authorization}`,
  ];

  it('refuses a wrong authorization without disclosing the binding, then abandons with the right one', async () => {
    const { worktree, lineage, revision } = await reviewing();
    const binding = bindingOf(worktree, lineage, revision);

    const refused = await run(worktree, command(lineage, revision, `${binding}\n`));

    expect(refused).toMatchObject({
      isError: true,
      body: { operation: 'review.abandon', code: 'authorization_mismatch', lineage_id: lineage },
    });
    expect(JSON.stringify(refused.body)).not.toContain('snapshot_identity');
    await expect(run(worktree, command(lineage, revision, binding))).resolves.toMatchObject({
      isError: false,
      body: { schema: 'rdd.review-abandoned/v1', lineage_id: lineage, authority: 'discarded' },
    });
  });

  it('works with RDD off and refuses an invalid actor or a stale revision', async () => {
    const { worktree, lineage, revision } = await reviewing();
    await run(worktree, ['mode', 'disable', '--scope=clone']);

    await expect(run(worktree, [...command(lineage, revision, 'x').slice(0, 4), '--actor=\n'])).resolves.toMatchObject({
      isError: true,
      body: { code: 'request_invalid', message: expect.stringContaining('[actor]') },
    });
    await expect(run(worktree, command(lineage, 'sha256:stale', 'x'))).resolves.toMatchObject({
      isError: true,
      body: { code: 'request_invalid' },
    });
    await expect(
      run(worktree, command(lineage, `sha256:${'0'.repeat(64)}`, bindingOf(worktree, lineage, revision))),
    ).resolves.toMatchObject({ isError: true, body: { code: 'revision_stale' } });
    await expect(
      run(worktree, command(lineage, revision, bindingOf(worktree, lineage, revision))),
    ).resolves.toMatchObject({
      isError: false,
    });
  });
});
