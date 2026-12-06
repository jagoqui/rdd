import { mapLimit } from '#shared/application/map-limit/map-limit.ts';
import { diffTrees } from '#snapshot/application/diff-trees/diff-trees.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { createLeadingDirectoryCheck } from '#snapshot/application/leading-directory-check/leading-directory-check.ts';
import { loadIndex } from '#snapshot/application/load-index/load-index.ts';
import { persistObjects } from '#snapshot/application/persist-objects/persist-objects.ts';
import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';
import { readCommitTree } from '#snapshot/application/read-commit-tree/read-commit-tree.ts';
import { refreshEntryGroup } from '#snapshot/application/refresh-entry/refresh-entry-group/refresh-entry-group.ts';
import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';
import { buildTree } from '#snapshot/domain/candidate-tree/build-tree/build-tree.ts';
import { changedSkipWorktreePaths } from '#snapshot/domain/candidate-tree/changed-skip-worktree-paths/changed-skip-worktree-paths.ts';
import { readCheckinSettings } from '#snapshot/domain/git-config/read-checkin-settings/read-checkin-settings.ts';
import { groupByPath } from '#snapshot/domain/git-index/group-by-path/group-by-path.ts';
import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { assertSafeNamespace } from '#snapshot/domain/namespace/assert-safe-namespace/assert-safe-namespace.ts';
import { createRefusalCollector } from '#snapshot/domain/refusal/refusal-collector/refusal-collector.ts';
import { createCheckinSettings } from '#testing/mocks/checkin-settings.mock.ts';
import { createGitConfig } from '#testing/mocks/git-config.mock.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';
import { createObjectDatabaseMock } from '#testing/mocks/object-database.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/application/diff-trees/diff-trees.ts');
vi.mock('#snapshot/application/leading-directory-check/leading-directory-check.ts');
vi.mock('#snapshot/application/load-index/load-index.ts');
vi.mock('#snapshot/application/persist-objects/persist-objects.ts');
vi.mock('#snapshot/application/read-commit-tree/read-commit-tree.ts');
vi.mock('#snapshot/application/refresh-entry/refresh-entry-group/refresh-entry-group.ts');
vi.mock('#snapshot/application/resolve-head-commit/resolve-head-commit.ts');
vi.mock('#snapshot/domain/candidate-tree/build-tree/build-tree.ts');
vi.mock('#snapshot/domain/candidate-tree/changed-skip-worktree-paths/changed-skip-worktree-paths.ts');
vi.mock('#snapshot/domain/git-config/read-checkin-settings/read-checkin-settings.ts');
vi.mock('#snapshot/domain/git-index/group-by-path/group-by-path.ts');
vi.mock('#snapshot/domain/identity/paths-digest/paths-digest.ts');
vi.mock('#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts');
vi.mock('#snapshot/domain/namespace/assert-safe-namespace/assert-safe-namespace.ts');
vi.mock('#snapshot/domain/refusal/refusal-collector/refusal-collector.ts');
vi.mock('#shared/application/map-limit/map-limit.ts');

const layout = { worktree: '/w', gitDir: '/w/.git', commonDir: '/w/.git', config: createGitConfig() };
const entry = createIndexEntry({ path: 'b' });
const candidate = [{ path: 'b', mode: 0o100644, oid: 'blob-b', skipWorktree: false }];
const refusals = { refuse: vi.fn(), throwFirst: vi.fn() };

const createPorts = () => {
  const objects = createObjectDatabaseMock();
  const attributes = { attributesFor: vi.fn() };
  const ports = {
    fs: createRepositoryFsMock(),
    layoutReader: { discover: vi.fn(async () => layout), resolveGitDir: vi.fn(), resolveCommonDir: vi.fn() },
    openObjectDatabase: vi.fn(() => objects),
    openAttributesReader: vi.fn(() => attributes),
  } satisfies FreezePorts;
  return { ports, objects, attributes };
};

const arrangeSuccessfulFreeze = (): void => {
  vi.mocked(createRefusalCollector).mockReturnValue(refusals);
  vi.mocked(resolveHeadCommit).mockResolvedValue('head');
  vi.mocked(readCommitTree).mockResolvedValue('base-tree');
  vi.mocked(loadIndex).mockResolvedValue({ entries: [entry], stat: undefined });
  vi.mocked(readCheckinSettings).mockReturnValue(createCheckinSettings());
  vi.mocked(groupByPath).mockReturnValue([[entry]]);
  vi.mocked(mapLimit).mockImplementation(async (items, _limit, run) => Promise.all(items.map(run)));
  vi.mocked(refreshEntryGroup).mockResolvedValue(candidate[0]);
  vi.mocked(buildTree).mockReturnValue({ oid: 'root', trees: new Map([['root', new Uint8Array([1])]]) });
  vi.mocked(diffTrees).mockImplementation(async (_source, _base, _candidate, _prefix, diff) => {
    diff.changed.push('z', 'ñ', 'b');
    diff.treesToWrite.add('root');
  });
  vi.mocked(changedSkipWorktreePaths).mockReturnValue([]);
  vi.mocked(persistObjects).mockResolvedValue(3);
  vi.mocked(pathsDigest).mockReturnValue('sha256:paths');
  vi.mocked(snapshotIdentity).mockReturnValue('sha256:identity');
};

describe('freezeCurrentChanges orchestration', () => {
  beforeEach(arrangeSuccessfulFreeze);

  it('composes the steps of git add -u, write-tree and diff-tree into a snapshot identity', async () => {
    const { ports, objects, attributes } = createPorts();

    const result = await freezeCurrentChanges(ports, {
      worktree: '/w',
      namespace: 'ns',
      concurrency: 4,
      globalConfigPaths: ['/g'],
    });

    expect(result).toEqual({
      kind: 'current-changes',
      baseTree: 'base-tree',
      candidateTree: 'root',
      paths: ['b', 'z', 'ñ'],
      pathsDigest: 'sha256:paths',
      identity: 'sha256:identity',
      stats: { entries: 1, rehashed: 0, objectsWritten: 3 },
    });
    expect(assertSafeNamespace).toHaveBeenCalledWith('ns');
    expect(ports.layoutReader.discover).toHaveBeenCalledWith('/w', ['/g']);
    expect(ports.openObjectDatabase).toHaveBeenCalledWith('/w/.git', 'ns');
    expect(resolveHeadCommit).toHaveBeenCalledWith(ports.fs, objects, '/w/.git', '/w/.git');
    expect(readCommitTree).toHaveBeenCalledWith(objects, 'head');
    expect(refreshEntryGroup).toHaveBeenCalledWith(expect.objectContaining({ attributes, worktree: '/w' }), [entry]);
    expect(createLeadingDirectoryCheck).toHaveBeenCalledWith(ports.fs, '/w');
    expect(diffTrees).toHaveBeenCalledWith(
      { objects, built: expect.any(Map) },
      'base-tree',
      'root',
      '',
      expect.anything(),
    );
    expect(persistObjects).toHaveBeenCalledWith(objects, [], [{ oid: 'root', content: new Uint8Array([1]) }], 4);
    expect(snapshotIdentity).toHaveBeenCalledWith({
      kind: 'current-changes',
      baseTree: 'base-tree',
      candidateTree: 'root',
      pathsDigest: 'sha256:paths',
    });
  });

  it('uses the default namespace, concurrency and config paths, and the empty tree on an unborn branch', async () => {
    const { ports } = createPorts();
    vi.mocked(resolveHeadCommit).mockResolvedValue(undefined);
    vi.mocked(refreshEntryGroup).mockResolvedValue(undefined);

    const result = await freezeCurrentChanges(ports, { worktree: '/w' });

    expect(result.baseTree).toBe('4b825dc642cb6eb9a060e54bf8d69288fbee4904');
    expect(result.stats.entries).toBe(0);
    expect(readCommitTree).not.toHaveBeenCalled();
    expect(assertSafeNamespace).toHaveBeenCalledWith('rdd');
    expect(ports.layoutReader.discover).toHaveBeenCalledWith('/w', []);
    expect(mapLimit).toHaveBeenCalledWith([[entry]], 64, expect.any(Function));
  });
});

describe('freezeCurrentChanges guards', () => {
  beforeEach(arrangeSuccessfulFreeze);

  it('validates the namespace before reading anything', async () => {
    const { ports } = createPorts();
    vi.mocked(assertSafeNamespace).mockImplementation(() => {
      throw new Error('invalid namespace');
    });

    await expect(freezeCurrentChanges(ports, { worktree: '/w', namespace: '..' })).rejects.toThrow('invalid namespace');
    expect(ports.layoutReader.discover).not.toHaveBeenCalled();
  });

  it('refuses changed skip-worktree paths and writes nothing when any refusal was collected', async () => {
    const { ports } = createPorts();
    vi.mocked(changedSkipWorktreePaths).mockReturnValue(['b']);
    refusals.throwFirst.mockImplementation(() => {
      throw new Error('refused');
    });

    await expect(freezeCurrentChanges(ports, { worktree: '/w' })).rejects.toThrow('refused');
    expect(changedSkipWorktreePaths).toHaveBeenCalledWith(candidate, ['b', 'z', 'ñ']);
    expect(refusals.refuse).toHaveBeenCalledWith('skip-worktree', 'b');
    expect(persistObjects).not.toHaveBeenCalled();
  });
});
