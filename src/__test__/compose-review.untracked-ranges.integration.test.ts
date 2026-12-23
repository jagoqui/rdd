import { newRepository, preflight, sandbox, start, write } from '#__test__/compose-review.harness.ts';
import { inventoryDigest } from '#snapshot/domain/untracked/inventory-digest/inventory-digest.ts';

afterAll(() => sandbox.cleanup());

const exclude = (paths: ReadonlyArray<string>) =>
  ({ scope: 'exclude', expectedInventory: inventoryDigest(paths), paths: [] }) as const;

const changed = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');

describe('START and STATUS over a worktree with untracked files: ranges and nested repositories', () => {
  it('refuses a worktree that holds another repository', async () => {
    const worktree = newRepository();
    changed(worktree);
    sandbox.initRepo(`${worktree}/vendor/other`);

    await expect(start(worktree, {})).resolves.toMatchObject({
      action: 'refused',
      reason_code: 'untracked_scope_undiscoverable',
    });
  });

  it('keeps ignoring untracked files for a committed range, which never reads the worktree', async () => {
    const worktree = newRepository();
    changed(worktree);
    sandbox.commitAll(worktree, 'change');
    write(worktree, 'notes.txt', 'scratch\n');
    const baseRef = sandbox.git(worktree, ['rev-parse', 'HEAD~1']).trim();

    await expect(
      preflight(worktree, { baseRef, committedOnly: true, untracked: exclude(['notes.txt']) }),
    ).resolves.toMatchObject({ action: 'execute' });
    await expect(preflight(worktree, { baseRef, committedOnly: true })).resolves.toMatchObject({
      action: 'execute',
    });
  });

  it('lets the overlay select untracked files too', async () => {
    const worktree = newRepository();
    const baseRef = sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();
    write(worktree, 'src/extra.ts', 'export const extra = 1;\n');
    const expectedInventory = inventoryDigest(['src/extra.ts']);

    await expect(preflight(worktree, { baseRef, workspaceOverlay: true })).resolves.toMatchObject({
      action: 'collect',
      reason_code: 'intended_untracked_selection_required',
    });
    await expect(
      preflight(worktree, {
        baseRef,
        workspaceOverlay: true,
        untracked: { scope: 'select', expectedInventory, paths: ['src/extra.ts'] },
      }),
    ).resolves.toMatchObject({ action: 'execute' });
  });
});
