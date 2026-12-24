import { newRepository, sandbox, write } from '#__test__/compose-review.harness.ts';
import { createAcknowledgePorts } from '#compose-acknowledge.ts';
import { overlayIdentity } from '#compose-boundary-history.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { freezeFixDiff } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.use-case.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

afterAll(() => sandbox.cleanup());

const repository = createRepositoryPorts({ fs: createNodeRepositoryFs() });

const readerFor = async (worktree: string) =>
  (
    await createAcknowledgePorts({
      fs: createNodeRepositoryFs(),
      writer: createNodeExclusiveFileWriter(),
      env: {},
      homeDir: sandbox.makeTempDir('rdd-home-'),
      worktree,
      clock: { now: () => new Date('2026-12-06T10:00:00.000Z') },
    })
  ).corrected;

describe('acknowledge corrected candidate reader for a staged lineage', () => {
  const stagedCorrection = async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    sandbox.git(worktree, ['add', 'src/a.ts']);
    const reviewed = await freezeCurrentChanges(repository, { worktree, projection: 'staged' });
    write(worktree, 'src/a.ts', 'export const a = 3;\n');
    sandbox.git(worktree, ['add', 'src/a.ts']);
    const projection = 'staged' as const;
    const fixDiff = await freezeFixDiff(repository, { worktree, baseTree: reviewed.candidateTree, projection });
    const current = await freezeCurrentChanges(repository, { worktree, projection });
    return { worktree, reviewed, fixDiff, current, corrected: await readerFor(worktree) };
  };

  it('answers the staged current-changes identity of the corrected index', async () => {
    const { worktree, reviewed, fixDiff, current, corrected } = await stagedCorrection();

    const identity = await corrected.currentIdentity({
      worktree,
      baseTree: reviewed.candidateTree,
      snapshot: fixDiff.identity,
      projection: 'staged',
    });

    expect(identity).toBe(current.identity);
    expect(identity).not.toBe((await freezeCurrentChanges(repository, { worktree })).identity);
  });

  it('answers nothing when the staged snapshot was read as a workspace one', async () => {
    const { worktree, reviewed, fixDiff, corrected } = await stagedCorrection();

    await expect(
      corrected.currentIdentity({ worktree, baseTree: reviewed.candidateTree, snapshot: fixDiff.identity }),
    ).resolves.toBeUndefined();
  });
});

describe('acknowledge corrected candidate reader for an overlay lineage', () => {
  it('answers the overlay identity over the original base, not a current-changes identity', async () => {
    const worktree = newRepository();
    const baseTree = (await freezeCurrentChanges(repository, { worktree })).candidateTree;
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    const reviewed = await freezeCurrentChanges(repository, { worktree });
    write(worktree, 'src/a.ts', 'export const a = 3;\n');
    const fixDiff = await freezeFixDiff(repository, { worktree, baseTree: reviewed.candidateTree });
    const current = await freezeCurrentChanges(repository, { worktree });

    const identity = await (await readerFor(worktree)).currentIdentity({
      worktree,
      baseTree: reviewed.candidateTree,
      snapshot: fixDiff.identity,
      overlayBase: baseTree,
    });

    expect(identity).toBe(
      overlayIdentity({ baseTree, candidateTree: current.candidateTree, paths: ['src/a.ts'] }).identity,
    );
    expect(identity).not.toBe(current.identity);
  });
});
