import { newRepository, preflight, sandbox, start, write } from '#__test__/compose-review.harness.ts';
import { inventoryDigest } from '#snapshot/domain/untracked/inventory-digest/inventory-digest.ts';

afterAll(() => sandbox.cleanup());

const identityOf = (wire: object): unknown =>
  'target' in wire && typeof wire.target === 'object' && wire.target !== null && 'identity' in wire.target
    ? wire.target.identity
    : undefined;

const exclude = (paths: ReadonlyArray<string>) =>
  ({ scope: 'exclude', expectedInventory: inventoryDigest(paths), paths: [] }) as const;

const changed = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');

describe('START and STATUS over a worktree with untracked files', () => {
  it('refuses to freeze a worktree whose untracked files nobody answered for', async () => {
    const worktree = newRepository();
    changed(worktree);
    write(worktree, 'notes.txt', 'scratch\n');

    await expect(start(worktree, {})).resolves.toMatchObject({
      action: 'refused',
      reason_code: 'untracked_inventory_undeclared',
    });
    await expect(preflight(worktree, {})).resolves.toMatchObject({
      action: 'collect',
      reason_code: 'intended_untracked_selection_required',
      inputs: [{ role: 'untracked_selection', eligible_paths: ['notes.txt'] }],
    });
  });

  it('freezes the same candidate with the untracked files excluded as without them', async () => {
    const clean = newRepository();
    changed(clean);
    const dirty = newRepository();
    changed(dirty);
    write(dirty, 'notes.txt', 'scratch\n');

    const expected = await preflight(clean, {});
    const answered = await preflight(dirty, { untracked: exclude(['notes.txt']) });

    expect(answered).toMatchObject({ action: 'execute' });
    expect(identityOf(answered)).toBe(identityOf(expected));
  });

  it('carries the declaration in the START it hands back', async () => {
    const worktree = newRepository();
    changed(worktree);
    write(worktree, 'notes.txt', 'scratch\n');
    const untracked = exclude(['notes.txt']);

    const wire = await preflight(worktree, { untracked });

    expect(JSON.stringify(wire)).toContain('--untracked-scope=exclude');
    expect(JSON.stringify(wire)).toContain(`--expected-untracked-inventory=${untracked.expectedInventory}`);
  });

  it('puts a selected untracked file into the candidate and changes its identity', async () => {
    const worktree = newRepository();
    changed(worktree);
    write(worktree, 'src/extra.ts', 'export const extra = 1;\n');
    const expectedInventory = inventoryDigest(['src/extra.ts']);

    const without = await preflight(worktree, { untracked: exclude(['src/extra.ts']) });
    const selected = await preflight(worktree, {
      untracked: { scope: 'select', expectedInventory, paths: ['src/extra.ts'] },
    });

    expect(identityOf(selected)).not.toBe(identityOf(without));
    expect(JSON.stringify(selected)).toContain('--intended-untracked=src/extra.ts');
  });

  it.each([
    [
      'a stale inventory digest',
      { scope: 'exclude', expectedInventory: inventoryDigest(['other.txt']), paths: [] },
      'stale_untracked_inventory',
    ],
    [
      'a selected path that is not untracked',
      { scope: 'select', expectedInventory: inventoryDigest(['notes.txt']), paths: ['src/a.ts'] },
      'intended_untracked_ineligible',
    ],
  ] as const)('refuses %s', async (_name, untracked, reason) => {
    const worktree = newRepository();
    changed(worktree);
    write(worktree, 'notes.txt', 'scratch\n');

    await expect(start(worktree, { untracked })).resolves.toMatchObject({ action: 'refused', reason_code: reason });
  });
});
