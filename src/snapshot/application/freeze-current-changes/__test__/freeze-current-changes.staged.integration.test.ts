import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { EMPTY_TREE } from '#snapshot/domain/git-object/git-object.constants.ts';
import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();
const ports = createRepositoryPorts({ fs: createNodeRepositoryFs() });

afterAll(() => sandbox.cleanup());

const freezeStaged = (worktree: string) => freezeCurrentChanges(ports, { worktree, projection: 'staged' });

// `GIT_INDEX_FILE=<copy> git write-tree` is the reference algorithm for the staged projection.
const oracleStagedTree = (worktree: string): string => sandbox.git(worktree, ['write-tree']).trim();

describe('freezeCurrentChanges with the staged projection', () => {
  it('freezes the index blobs and ignores unstaged edits and untracked files', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'a.txt', 'a1\n');
    write(dir, 'b.txt', 'b1\n');
    sandbox.commitAll(dir, 'base');
    write(dir, 'a.txt', 'a2\n');
    sandbox.git(dir, ['add', 'a.txt']);
    write(dir, 'a.txt', 'a3 unstaged\n');
    write(dir, 'b.txt', 'b2 unstaged\n');
    write(dir, 'new.txt', 'untracked\n');

    const result = await freezeStaged(dir);

    expect(result.candidateTree).toBe(oracleStagedTree(dir));
    expect(result.paths).toEqual(['a.txt']);
    expect(result.projection).toBe('staged');
  });

  it('stamps the staged identity with the v4 domain input', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'a.txt', 'a1\n');
    sandbox.commitAll(dir, 'base');
    write(dir, 'a.txt', 'a2\n');
    sandbox.git(dir, ['add', 'a.txt']);

    const result = await freezeStaged(dir);

    expect(result.identity).toBe(
      snapshotIdentity({
        kind: 'current-changes',
        projection: 'staged',
        baseTree: result.baseTree,
        candidateTree: result.candidateTree,
        pathsDigest: pathsDigest(['a.txt']),
      }),
    );
    const workspace = await freezeCurrentChanges(ports, { worktree: dir });
    expect(workspace.identity).not.toBe(result.identity);
    expect(workspace.projection).toBeUndefined();
  });

  it('uses the empty tree as base on an unborn branch with staged content', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'first.txt', 'first\n');
    sandbox.git(dir, ['add', 'first.txt']);

    const result = await freezeStaged(dir);

    expect(result.baseTree).toBe(EMPTY_TREE);
    expect(result.candidateTree).toBe(oracleStagedTree(dir));
    expect(result.paths).toEqual(['first.txt']);
  });
});

describe('freezeCurrentChanges with the staged projection: index edge cases', () => {
  it('omits an intent-to-add entry like git write-tree does', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'a.txt', 'a1\n');
    sandbox.commitAll(dir, 'base');
    write(dir, 'planned.txt', 'planned\n');
    sandbox.git(dir, ['add', '-N', 'planned.txt']);

    const result = await freezeStaged(dir);

    expect(result.candidateTree).toBe(oracleStagedTree(dir));
    expect(result.paths).toEqual([]);
  });

  it('refuses an unmerged index entry', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'conflict.txt', 'base\n');
    sandbox.commitAll(dir, 'base');
    const main = sandbox.git(dir, ['rev-parse', '--abbrev-ref', 'HEAD']).trim();
    sandbox.git(dir, ['checkout', '-b', 'other']);
    write(dir, 'conflict.txt', 'other\n');
    sandbox.commitAll(dir, 'other');
    sandbox.git(dir, ['checkout', main]);
    write(dir, 'conflict.txt', 'main\n');
    sandbox.commitAll(dir, 'main');
    try {
      sandbox.git(dir, ['merge', 'other']);
    } catch {
      // the conflicting merge is the arrangement: it leaves unmerged index entries
    }

    const error = await freezeStaged(dir).then(
      () => undefined,
      (reason: unknown) => reason,
    );

    expect(error).toBeInstanceOf(RepositoryFeatureUnsupportedError);
    expect(error).toMatchObject({ feature: 'unmerged-index', paths: ['conflict.txt'] });
  });
});
