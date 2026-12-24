import { newRepository, readRecord, write } from '#__test__/compose-review.harness.ts';
import { run, sandbox, stringField } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

// The base commit holds `a = 1`; HEAD adds a committed edit and the worktree carries one more edit on top.
const overlayRepository = (): { readonly worktree: string; readonly base: string } => {
  const worktree = newRepository();
  const base = sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();
  write(worktree, 'docs/readme.md', '# readme\n\nCommitted line.\n');
  sandbox.commitAll(worktree, 'committed edit');
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  return { worktree, base };
};

const field = (body: object, key: string): unknown => (key in body ? Reflect.get(body, key) : undefined);

const targetIdentityOf = (body: object): string => {
  const target = field(body, 'target');
  if (typeof target !== 'object' || target === null) {
    throw new TypeError('the answer carries no target');
  }
  return stringField(target, 'identity');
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

describe('the workspace overlay over a real repository', () => {
  it('reviews the committed range and the live worktree together, which a plain base ref refuses', async () => {
    const { worktree, base } = overlayRepository();

    await expect(run(worktree, ['status', `--base-ref=${base}`, '--next-transition', '--json'])).resolves.toMatchObject(
      {
        isError: true,
        body: { code: 'worktree_dirty_without_committed_only' },
      },
    );
    const overlay = await run(worktree, [
      'status',
      `--base-ref=${base}`,
      '--workspace-overlay',
      '--next-transition',
      '--json',
    ]);

    expect(overlay.isError).toBeFalsy();
    expect(commandOf(overlay.body)).toContain('--workspace-overlay');
    expect(commandOf(overlay.body)).toContain(`--base-ref=${base}`);
    expect(commandOf(overlay.body)).toMatch(/--target-evidence=v1:base-workspace-overlay:/u);
    expect(commandOf(overlay.body)).not.toContain('committed-only');
  });

  it('starts an overlay review whose frozen change set holds both the committed and the worktree edit', async () => {
    const { worktree, base } = overlayRepository();

    const started = (await run(worktree, ['start', `--base-ref=${base}`, '--workspace-overlay', '--consent=granted']))
      .body;
    const lineage = stringField(started, 'lineage_id');

    expect(started).toMatchObject({
      action: 'created',
      changed_files: 2,
      target: { kind: 'base-workspace-overlay', base_ref: base },
    });
    expect(readRecord(worktree, lineage)).toMatchObject({
      state: { target: { kind: 'base-workspace-overlay', baseRef: base } },
    });
    const bound = await run(worktree, [
      'status',
      `--lineage=${lineage}`,
      `--revision=${stringField(started, 'revision')}`,
    ]);
    expect(bound.body).toMatchObject({ action: 'collect', lineage_id: lineage });
  });
});

describe('the workspace overlay identity and token', () => {
  it('mints an identity of its own, so a committed-range receipt over the same trees is never taken for it', async () => {
    const { worktree, base } = overlayRepository();
    sandbox.commitAll(worktree, 'commit the worktree edit');

    const overlay = (await run(worktree, ['start', `--base-ref=${base}`, '--workspace-overlay', '--consent=granted']))
      .body;
    const committed = (await run(worktree, ['start', `--base-ref=${base}`, '--committed-only', '--consent=granted']))
      .body;

    expect(overlay).toMatchObject({ target: { kind: 'base-workspace-overlay' } });
    expect(committed).toMatchObject({ target: { kind: 'base-diff' } });
    expect(targetIdentityOf(overlay)).not.toBe(targetIdentityOf(committed));
    expect(field(overlay, 'changed_files')).toBe(field(committed, 'changed_files'));
  });

  it('refuses a stale target token once the worktree moved on', async () => {
    const { worktree, base } = overlayRepository();
    const status = await run(worktree, [
      'status',
      `--base-ref=${base}`,
      '--workspace-overlay',
      '--next-transition',
      '--json',
    ]);
    const token = /--target-evidence=(\S+)/u.exec(commandOf(status.body))?.[1] ?? '';
    write(worktree, 'src/a.ts', 'export const a = 3;\n');

    await expect(
      run(worktree, [
        'start',
        `--base-ref=${base}`,
        '--workspace-overlay',
        `--target-evidence=${token}`,
        '--consent=granted',
      ]),
    ).resolves.toMatchObject({ isError: true, body: { code: 'stale_target_identity' } });
  });
});

describe('the workspace overlay flag combinations', () => {
  it.each([
    ['without a base ref', ['--workspace-overlay']],
    ['with the committed-only flag', ['--base-ref=HEAD', '--workspace-overlay', '--committed-only']],
    ['with the staged projection', ['--base-ref=HEAD', '--workspace-overlay', '--projection=staged']],
  ])('refuses the overlay %s as a malformed request', async (_name, flags) => {
    const { worktree } = overlayRepository();

    await expect(run(worktree, ['status', ...flags])).resolves.toMatchObject({
      isError: true,
      body: {
        operation: 'review.status',
        code: 'request_invalid',
        message: expect.stringContaining('[workspace-overlay]'),
      },
    });
    await expect(run(worktree, ['start', ...flags, '--consent=granted'])).resolves.toMatchObject({
      isError: true,
      body: {
        operation: 'review.start',
        code: 'request_invalid',
        message: expect.stringContaining('[workspace-overlay]'),
      },
    });
  });

  it('keeps assess closed to the overlay: it still reads a candidate the overlay is not part of', async () => {
    const { worktree } = overlayRepository();

    await expect(run(worktree, ['assess', '--workspace-overlay'])).resolves.toMatchObject({
      isError: true,
      body: { code: 'flag_unknown' },
    });
  });

  it('answers the unresolved base ref of an overlay like any other base ref', async () => {
    const { worktree } = overlayRepository();

    await expect(run(worktree, ['status', '--base-ref=no-such-ref', '--workspace-overlay'])).resolves.toMatchObject({
      isError: true,
      body: { code: 'base_ref_unresolvable' },
    });
  });

  it('keeps the previous answers of the committed range and the workspace, untouched by the new flag', async () => {
    const worktree = newRepository();
    const base = sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    sandbox.commitAll(worktree, 'committed edit');

    const committed = await run(worktree, ['status', `--base-ref=${base}`, '--committed-only', '--next-transition']);
    const workspace = await run(worktree, ['status', '--next-transition', '--json']);

    expect(commandOf(committed.body)).toContain('--committed-only');
    expect(commandOf(committed.body)).toMatch(/--target-evidence=v1:base-diff:/u);
    expect(workspace).toMatchObject({ isError: true, body: { code: 'no_pending_changes' } });
  });
});

describe('the capabilities of the overlay', () => {
  it('advertises the overlay feature as supported', async () => {
    const worktree = newRepository();

    const { body } = await run(worktree, ['capabilities']);

    expect(JSON.stringify(body)).toMatch(/"name":"base_ref_workspace_overlay","supported":true/u);
  });
});
