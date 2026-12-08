import { diffTrees } from '#snapshot/application/diff-trees/diff-trees.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { freezeFixDiff } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.use-case.ts';
import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';
import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { createGitConfig } from '#testing/mocks/git-config.mock.ts';
import { createObjectDatabaseMock } from '#testing/mocks/object-database.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/application/diff-trees/diff-trees.ts');
vi.mock('#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts');
vi.mock('#snapshot/domain/identity/paths-digest/paths-digest.ts');
vi.mock('#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts');

const layout = { worktree: '/w', gitDir: '/w/.git', commonDir: '/w/.git', config: createGitConfig() };
const previousCandidate = 'p'.repeat(40);

const createPorts = () => {
  const objects = createObjectDatabaseMock();
  const ports = {
    fs: createRepositoryFsMock(),
    layoutReader: { discover: vi.fn(async () => layout), resolveGitDir: vi.fn(), resolveCommonDir: vi.fn() },
    openObjectDatabase: vi.fn(() => objects),
    openAttributesReader: vi.fn(),
  } satisfies FreezePorts;
  return { ports, objects };
};

const arrangeFreeze = (): void => {
  vi.mocked(freezeCurrentChanges).mockResolvedValue({
    kind: 'current-changes',
    baseTree: 'head-tree',
    candidateTree: 'corrected-tree',
    paths: ['wide-path-vs-head'],
    pathsDigest: 'sha256:vs-head',
    identity: 'sha256:vs-head-identity',
    stats: { entries: 5, rehashed: 2, objectsWritten: 4 },
  });
  vi.mocked(diffTrees).mockImplementation(async (_source, _base, _candidate, _prefix, diff) => {
    diff.changed.push('z', 'ñ', 'b');
  });
  vi.mocked(pathsDigest).mockReturnValue('sha256:fix-paths');
  vi.mocked(snapshotIdentity).mockReturnValue('sha256:fix-identity');
};

describe('freezeFixDiff result', () => {
  beforeEach(arrangeFreeze);

  it('freezes the working tree and reports it as a fix-diff whose base is the given previous candidate', async () => {
    const { ports } = createPorts();

    const result = await freezeFixDiff(ports, { worktree: '/w', namespace: 'ns', baseTree: previousCandidate });

    expect(result).toEqual({
      kind: 'fix-diff',
      baseTree: previousCandidate,
      candidateTree: 'corrected-tree',
      paths: ['b', 'z', 'ñ'],
      pathsDigest: 'sha256:fix-paths',
      identity: 'sha256:fix-identity',
      stats: { entries: 5, rehashed: 2, objectsWritten: 4 },
    });
  });

  it('keys the identity on the fix-diff kind, the previous candidate, the corrected tree and the delta paths', async () => {
    const { ports } = createPorts();

    await freezeFixDiff(ports, { worktree: '/w', baseTree: previousCandidate });

    expect(pathsDigest).toHaveBeenCalledWith(['b', 'z', 'ñ']);
    expect(snapshotIdentity).toHaveBeenCalledWith({
      kind: 'fix-diff',
      baseTree: previousCandidate,
      candidateTree: 'corrected-tree',
      pathsDigest: 'sha256:fix-paths',
    });
  });

  it('reports no paths when the corrected tree equals the previous candidate', async () => {
    const { ports } = createPorts();
    vi.mocked(diffTrees).mockResolvedValue(undefined);

    const result = await freezeFixDiff(ports, { worktree: '/w', baseTree: 'corrected-tree' });

    expect(result.paths).toEqual([]);
  });
});

describe('freezeFixDiff collaborators', () => {
  beforeEach(arrangeFreeze);

  it('delegates the freezing to the current-changes use case without the base tree', async () => {
    const { ports } = createPorts();

    await freezeFixDiff(ports, { worktree: '/w', namespace: 'ns', concurrency: 4, baseTree: previousCandidate });

    expect(freezeCurrentChanges).toHaveBeenCalledWith(ports, { worktree: '/w', namespace: 'ns', concurrency: 4 });
  });

  it('passes the optional global config paths through', async () => {
    const { ports } = createPorts();

    await freezeFixDiff(ports, { worktree: '/w', globalConfigPaths: ['/g'], baseTree: previousCandidate });

    expect(freezeCurrentChanges).toHaveBeenCalledWith(ports, { worktree: '/w', globalConfigPaths: ['/g'] });
  });

  it('diffs the previous candidate tree against the corrected tree using the namespaced object database', async () => {
    const { ports, objects } = createPorts();

    await freezeFixDiff(ports, { worktree: '/w', namespace: 'ns', baseTree: previousCandidate });

    expect(ports.layoutReader.discover).toHaveBeenCalledWith('/w', []);
    expect(ports.openObjectDatabase).toHaveBeenCalledWith('/w/.git', 'ns');
    expect(diffTrees).toHaveBeenCalledWith(
      { objects, built: expect.any(Map) },
      previousCandidate,
      'corrected-tree',
      '',
      expect.anything(),
    );
  });

  it('opens the object database under the default namespace and forwards the global config paths', async () => {
    const { ports } = createPorts();

    await freezeFixDiff(ports, { worktree: '/w', globalConfigPaths: ['/g'], baseTree: previousCandidate });

    expect(ports.layoutReader.discover).toHaveBeenCalledWith('/w', ['/g']);
    expect(ports.openObjectDatabase).toHaveBeenCalledWith('/w/.git', 'rdd');
  });

  it('propagates a freeze refusal without reading any tree', async () => {
    const { ports } = createPorts();
    vi.mocked(freezeCurrentChanges).mockRejectedValue(new Error('refused'));

    await expect(freezeFixDiff(ports, { worktree: '/w', baseTree: previousCandidate })).rejects.toThrow('refused');
    expect(diffTrees).not.toHaveBeenCalled();
  });
});
