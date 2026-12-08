import { newRepository, write } from '#__test__/compose-review.harness.ts';
import { field, run, sandbox } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';

afterAll(() => sandbox.cleanup());

const changeSource = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');

describe('mode verb over a real repository', () => {
  it('reports the mode status wire without an error', async () => {
    const worktree = newRepository();

    await expect(run(worktree, ['mode'])).resolves.toMatchObject({
      isError: false,
      body: { schema: 'rdd.rdd-mode-status/v1', effective: 'on' },
    });
    await expect(run(worktree, ['review.mode', 'status'])).resolves.toMatchObject({ isError: false });
  });

  it('disables and re-enables the clone, guarding the change with the revision it read', async () => {
    const worktree = newRepository();

    const off = await run(worktree, ['mode', 'disable', '--scope=clone']);
    expect(off).toMatchObject({ isError: false, body: { effective: 'off', source: 'clone', clone: 'off' } });
    const revision = String(field(off.body, 'revision'));

    await expect(
      run(worktree, ['mode', 'enable', '--scope=clone', '--expected-revision=sha256:no']),
    ).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.mode', code: 'clone_mode_revision_mismatch' },
    });
    await expect(
      run(worktree, ['mode', 'enable', '--scope', 'clone', `--expected-revision=${revision}`]),
    ).resolves.toMatchObject({ isError: false, body: { effective: 'on' } });
  });

  it('refuses a global change while the environment decides', async () => {
    const worktree = newRepository();

    await expect(run(worktree, ['mode', 'disable', '--scope=global'], { RDD_ENABLED: 'on' })).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.mode', code: 'global_mode_set_by_environment', next_action: 'stop' },
    });
  });

  it('changes the global level when nothing else decides it', async () => {
    const worktree = newRepository();

    await expect(run(worktree, ['mode', 'disable', '--scope=global'], {})).resolves.toMatchObject({
      isError: false,
      body: { global: 'off', effective: 'off', source: 'global' },
    });
  });

  it.each([
    [['mode', 'bogus'], 'action'],
    [['mode', 'enable'], 'scope'],
    [['mode', 'disable', '--scope=planet'], 'scope'],
  ])('refuses %j as an invalid %s', async (command, name) => {
    const worktree = newRepository();

    await expect(run(worktree, command)).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.mode', code: 'request_invalid', message: expect.stringContaining(`[${name}]`) },
    });
  });
});

describe('capabilities verb', () => {
  it('advertises this server and whether the reviewer credential is configured', async () => {
    const worktree = newRepository();

    await expect(run(worktree, ['capabilities'])).resolves.toMatchObject({
      isError: false,
      body: {
        schema: 'rdd.review-integration.capabilities/v2.6',
        package: { name: 'rdd-mcp', release_channel: 'prerelease' },
        reviewer_backends: [{ id: 'llm-api', credential: 'configured' }],
      },
    });
    await expect(run(worktree, ['capabilities', '--contract=rdd.review-integration/v2'], {})).resolves.toMatchObject({
      body: { reviewer_backends: [{ credential: 'missing' }] },
    });
  });

  it('refuses another contract with a typed failure', async () => {
    await expect(run(newRepository(), ['capabilities', '--contract=rdd.review-integration/v1'])).resolves.toMatchObject(
      {
        isError: true,
        body: { operation: 'review.capabilities', code: 'contract_unsupported' },
      },
    );
  });
});

describe('assess verb over a real repository', () => {
  it('answers the assessment wire for a passive and for a risky change', async () => {
    const worktree = newRepository();
    write(worktree, 'docs/readme.md', '# readme\nmore\n');
    await expect(run(worktree, ['assess', '--json'])).resolves.toMatchObject({
      isError: false,
      body: { schema: 'rdd.review-assessment/v1', risk: 'passive', review_due: false },
    });

    changeSource(worktree);
    await expect(run(worktree, ['assess', '--committed-only=false', '--agent=claude-code'])).resolves.toMatchObject({
      isError: false,
      body: { risk: 'medium', review_due: false, review_due_reason: 'under_budget' },
    });
  });

  it('turns every assess refusal into a typed failure', async () => {
    const worktree = newRepository();
    await expect(run(worktree, ['assess'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.assess', code: 'no_pending_changes' },
    });
    changeSource(worktree);
    await expect(run(worktree, ['assess', '--escalate-item=3'])).resolves.toMatchObject({
      isError: true,
      body: { code: 'escalation_unpaired' },
    });
    await expect(run(worktree, ['assess', '--base-ref=no-such-ref', '--committed-only'])).resolves.toMatchObject({
      isError: true,
      body: { code: 'base_ref_unresolvable' },
    });
    const head = sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();
    await expect(run(worktree, ['assess', `--base-ref=${head}`])).resolves.toMatchObject({
      isError: true,
      body: { code: 'worktree_dirty_without_committed_only' },
    });
  });

  it('applies a paired escalation to the assessment', async () => {
    const worktree = newRepository();
    write(worktree, 'docs/readme.md', '# readme\nmore\n');

    await expect(
      run(worktree, ['assess', '--escalate-item=security', '--escalate-reason=touches the auth boundary']),
    ).resolves.toMatchObject({ isError: false, body: { risk: 'high', escalation: { item: 2, id: 'security' } } });
  });
});

describe('schema verb', () => {
  const anywhere = (): string => sandbox.makeTempDir('rdd-schema-');

  it.each([...PUBLISHED_SCHEMAS])('answers %s with the published schema as is', async (name, schema) => {
    await expect(run(anywhere(), ['schema', `--name=${name}`])).resolves.toEqual({ isError: false, body: schema });
  });

  it.each([...PUBLISHED_SCHEMAS])('publishes %s under the id the schema itself declares', (name, schema) => {
    const declared = field(field(schema, 'properties') ?? {}, 'schema');
    const constant = typeof declared === 'object' && declared !== null ? field(declared, 'const') : undefined;

    expect(constant ?? field(schema, '$id')).toBe(constant === undefined ? `${name}.json` : name);
  });

  it.each([[['schema', '--name=rdd.review-unknown/v9']], [['schema']]])(
    'refuses %j as an invalid name',
    async (command) => {
      await expect(run(anywhere(), command)).resolves.toMatchObject({
        isError: true,
        body: { operation: 'review.schema', code: 'request_invalid', message: expect.stringContaining('[name]') },
      });
    },
  );
});
