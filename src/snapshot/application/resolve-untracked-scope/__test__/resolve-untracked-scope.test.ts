import type { UntrackedDeclaration } from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { loadIndex } from '#snapshot/application/load-index/load-index.ts';
import { resolveUntrackedScope } from '#snapshot/application/resolve-untracked-scope/resolve-untracked-scope.use-case.ts';
import { inventoryDigest } from '#snapshot/domain/untracked/inventory-digest/inventory-digest.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();
const fs = createNodeRepositoryFs();
const ports = createRepositoryPorts({ fs });

afterAll(() => sandbox.cleanup());

const repoWith = (untracked: ReadonlyArray<string>) => {
  const dir = sandbox.initRepo(sandbox.makeTempDir());
  write(dir, 'tracked.txt', 't\n');
  sandbox.git(dir, ['add', 'tracked.txt']);
  sandbox.git(dir, ['commit', '-q', '-m', 'base']);
  for (const path of untracked) {
    write(dir, path, 'u\n');
  }
  return dir;
};

const resolve = async (worktree: string, declaration?: UntrackedDeclaration) => {
  const layout = await ports.layoutReader.discover(worktree, []);
  const index = await loadIndex(fs, layout.gitDir);
  return resolveUntrackedScope({
    fs,
    worktree: layout.worktree,
    commonDir: layout.commonDir,
    trackedPaths: new Set(index.entries.map((entry) => entry.path)),
    ...(declaration === undefined ? {} : { declaration }),
  });
};

describe('resolveUntrackedScope', () => {
  it('has nothing to say when the worktree holds no untracked file and nothing is declared', async () => {
    expect(await resolve(repoWith([]))).toEqual({ kind: 'none' });
  });

  it('asks for a declaration when untracked files exist and none is declared', async () => {
    const outcome = await resolve(repoWith(['b.txt', 'a.txt']));
    expect(outcome).toEqual({
      kind: 'required',
      inventory: ['a.txt', 'b.txt'],
      digest: inventoryDigest(['a.txt', 'b.txt']),
    });
  });

  it('accepts exclude with the current digest and selects no file', async () => {
    const dir = repoWith(['a.txt']);
    const declaration = { scope: 'exclude', expectedInventory: inventoryDigest(['a.txt']), paths: [] } as const;
    expect(await resolve(dir, declaration)).toEqual({ kind: 'declared', intended: [] });
  });

  it('accepts select of files from the inventory', async () => {
    const dir = repoWith(['a.txt', 'b.txt']);
    const declaration = {
      scope: 'select',
      expectedInventory: inventoryDigest(['a.txt', 'b.txt']),
      paths: ['b.txt'],
    } as const;
    expect(await resolve(dir, declaration)).toEqual({ kind: 'declared', intended: ['b.txt'] });
  });

  it('refuses a stale digest', async () => {
    const dir = repoWith(['a.txt']);
    const declaration = { scope: 'exclude', expectedInventory: inventoryDigest(['other.txt']), paths: [] } as const;
    expect(await resolve(dir, declaration)).toEqual({ kind: 'refused', reason: 'stale_untracked_inventory' });
  });

  it('refuses a selected path that is not in the inventory', async () => {
    const dir = repoWith(['a.txt']);
    const declaration = {
      scope: 'select',
      expectedInventory: inventoryDigest(['a.txt']),
      paths: ['tracked.txt'],
    } as const;
    expect(await resolve(dir, declaration)).toEqual({ kind: 'refused', reason: 'intended_untracked_ineligible' });
  });

  it('refuses a worktree that holds another repository', async () => {
    const dir = repoWith([]);
    sandbox.initRepo(`${dir}/nested`);
    expect(await resolve(dir)).toEqual({ kind: 'refused', reason: 'untracked_scope_undiscoverable' });
  });

  it('lets an unexpected file system failure through instead of calling it a refusal', async () => {
    const dir = repoWith(['a.txt']);
    const layout = await ports.layoutReader.discover(dir, []);
    const broken = { ...fs, readdir: () => Promise.reject(new Error('disk gone')) };

    await expect(
      resolveUntrackedScope({
        fs: broken,
        worktree: layout.worktree,
        commonDir: layout.commonDir,
        trackedPaths: new Set(),
      }),
    ).rejects.toThrow('disk gone');
  });
});
