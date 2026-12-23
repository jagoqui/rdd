import { newRepository, readRecord, write } from '#__test__/compose-review.harness.ts';
import { run, sandbox, stringField } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

// `a.ts` is staged with one edit and carries a second, unstaged edit on top.
const stageOneEdit = (worktree: string): void => {
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  sandbox.git(worktree, ['add', 'src/a.ts']);
  write(worktree, 'src/a.ts', 'export const a = 3; // unstaged\n');
};

const commandOf = (body: unknown): string => {
  if (
    typeof body === 'object' &&
    body !== null &&
    'next_transition' in body &&
    typeof body.next_transition === 'object' &&
    body.next_transition !== null &&
    'command' in body.next_transition &&
    typeof body.next_transition.command === 'string'
  ) {
    return body.next_transition.command;
  }
  throw new Error('the answer carries no next_transition command');
};

describe('the staged projection over a real repository', () => {
  it('advertises both projections', async () => {
    const worktree = newRepository();

    await expect(run(worktree, ['capabilities'])).resolves.toMatchObject({
      body: { projections: ['staged', 'workspace'] },
    });
  });

  it('answers a START bound to the staged projection and a staged target token', async () => {
    const worktree = newRepository();
    stageOneEdit(worktree);

    const staged = await run(worktree, ['status', '--projection=staged', '--next-transition', '--json']);
    const workspace = await run(worktree, ['status', '--next-transition', '--json']);

    expect(commandOf(staged.body)).toContain('--projection=staged');
    expect(commandOf(staged.body)).toMatch(/--target-evidence=v2:current-changes:staged:/u);
    expect(commandOf(workspace.body)).not.toContain('projection');
    expect(commandOf(workspace.body)).toMatch(/--target-evidence=v1:current-changes:/u);
  });

  it('starts a review of the index, stores only the staged marker and stays bound to its token', async () => {
    const worktree = newRepository();
    stageOneEdit(worktree);

    const started = (await run(worktree, ['start', '--projection=staged', '--consent=granted'])).body;
    const lineage = stringField(started, 'lineage_id');

    expect(started).toMatchObject({ action: 'created', target: { kind: 'current-changes', projection: 'staged' } });
    expect(readRecord(worktree, lineage)).toMatchObject({
      state: { target: { kind: 'current-changes', projection: 'staged' } },
    });
    const bound = await run(worktree, [
      'status',
      `--lineage=${lineage}`,
      `--revision=${stringField(started, 'revision')}`,
    ]);
    expect(bound.body).toMatchObject({ action: 'collect', lineage_id: lineage });
  });

  it('ignores unstaged edits: nothing staged means nothing to review', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');

    await expect(run(worktree, ['status', '--projection=staged'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.status', code: 'no_pending_changes' },
    });
  });
});

describe('the projection flag over a real repository', () => {
  it('refuses a projection value the server does not serve, without touching the repository', async () => {
    const worktree = newRepository();
    stageOneEdit(worktree);

    await expect(run(worktree, ['status', '--projection=overlay'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.status', code: 'request_invalid', message: expect.stringContaining('[projection]') },
    });
    await expect(run(worktree, ['start', '--projection=overlay', '--consent=granted'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.start', code: 'request_invalid', message: expect.stringContaining('[projection]') },
    });
  });

  it('keeps the workspace answer identical when the projection is spelled out', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');

    const implicit = await run(worktree, ['status', '--next-transition', '--json']);
    const explicit = await run(worktree, ['status', '--projection=workspace', '--next-transition', '--json']);

    expect(explicit.body).toEqual(implicit.body);
  });

  it('never writes a projection into a workspace record, so stored bytes stay as they were', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');

    const started = (await run(worktree, ['start', '--projection=workspace', '--consent=granted'])).body;

    expect(JSON.stringify(readRecord(worktree, stringField(started, 'lineage_id')))).not.toContain('projection');
  });
});

describe('the staged projection with a base ref', () => {
  it.each([
    ['a base ref', ['--base-ref=HEAD']],
    ['a committed range', ['--base-ref=HEAD', '--committed-only']],
  ])(
    'refuses the staged projection with %s as a malformed request, never a silent workspace range',
    async (_name, flags) => {
      const worktree = newRepository();
      stageOneEdit(worktree);

      await expect(run(worktree, ['status', '--projection=staged', ...flags])).resolves.toMatchObject({
        isError: true,
        body: { operation: 'review.status', code: 'request_invalid', message: expect.stringContaining('[projection]') },
      });
      await expect(
        run(worktree, ['start', '--projection=staged', ...flags, '--consent=granted']),
      ).resolves.toMatchObject({
        isError: true,
        body: { operation: 'review.start', code: 'request_invalid', message: expect.stringContaining('[projection]') },
      });
    },
  );

  it('does not call a base ref on the workspace projection malformed', async () => {
    const worktree = newRepository();

    const result = await run(worktree, ['status', '--projection=workspace', '--base-ref=HEAD', '--committed-only']);

    expect(result.body).not.toMatchObject({ code: 'request_invalid' });
  });
});
