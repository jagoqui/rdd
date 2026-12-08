import { existsSync } from 'node:fs';

import { newRepository, readRecord, sandbox, transactionsDir, write } from '#__test__/compose-review.harness.ts';
import { bodyOf, connectE1, review, textValue, wire } from '#__test__/e1-server.fixture.ts';

afterAll(() => sandbox.cleanup());

const committedRange = () => {
  const worktree = newRepository();
  const base = sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  sandbox.commitAll(worktree, 'change the constant');
  return { worktree, base };
};

describe('E1 commit-range review over the MCP review tool', () => {
  it('assesses and starts a committed range even while the worktree carries unrelated edits', async () => {
    const { worktree, base } = committedRange();
    write(worktree, 'docs/readme.md', '# readme\nunrelated edit\n');
    const { client } = await connectE1(worktree);
    const range = [`--base-ref=${base}`, '--committed-only'];

    const assessed = bodyOf(await review(client, ['assess', ...range]));
    const started = bodyOf(await review(client, ['start', ...range, '--consent=granted']));

    expect(assessed).toMatchObject(wire({ candidate: { kind: 'base-diff', baseRef: expect.any(String) } }));
    expect(started).toMatchObject(
      wire({
        action: 'created',
        state: 'reviewing',
        target: { kind: 'base-diff', baseRef: expect.any(String) },
      }),
    );
    expect(readRecord(worktree, textValue(started, 'lineage_id'))).toMatchObject(
      wire({ state: { status: 'reviewing' } }),
    );
  });

  it('refuses a dirty worktree without committed-only and persists nothing', async () => {
    const { worktree, base } = committedRange();
    write(worktree, 'docs/readme.md', '# readme\nunrelated edit\n');
    const { client } = await connectE1(worktree);

    const refused = await review(client, ['start', `--base-ref=${base}`, '--consent=granted']);

    expect(refused).toMatchObject(
      wire({
        isError: true,
        structuredContent: {
          operation: 'review.start',
          code: 'worktree_dirty_without_committed_only',
          mutationOutcome: 'not_started',
        },
      }),
    );
    expect(existsSync(transactionsDir(worktree))).toBe(false);
  });
});
