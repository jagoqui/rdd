import { newRepository, sandbox, write } from '#__test__/compose-review.harness.ts';
import { createCorrectionFreezer } from '#compose-capture-freezer.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import { createTreeReader } from '#review-capture/infrastructure/tree-reader/tree-reader.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

afterAll(() => sandbox.cleanup());

const repository = createRepositoryPorts({ fs: createNodeRepositoryFs() });

const freezerFor = async (worktree: string) => {
  const layout = await repository.layoutReader.discover(worktree, []);
  const trees = createTreeReader(repository.openObjectDatabase(layout.commonDir, DEFAULT_NAMESPACE));
  return createCorrectionFreezer(repository, layout.worktree, trees);
};

const targetOf = (
  frozen: Awaited<ReturnType<typeof freezeCurrentChanges>>,
  projection?: 'staged',
): CandidateTarget => ({
  kind: 'current-changes',
  ...(projection === undefined ? {} : { projection }),
  baseTree: frozen.baseTree,
  candidateTree: frozen.candidateTree,
  identity: frozen.identity,
  pathsDigest: frozen.pathsDigest,
});

describe('correction freezer', () => {
  it('freezes the index of a staged lineage and ignores an unstaged edit', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    sandbox.git(worktree, ['add', 'src/a.ts']);
    const reviewed = await freezeCurrentChanges(repository, { worktree, projection: 'staged' });
    write(worktree, 'src/a.ts', 'export const a = 3;\n');
    sandbox.git(worktree, ['add', 'src/a.ts']);
    write(worktree, 'src/a.ts', 'export const a = 4;\n');

    const outcome = await (await freezerFor(worktree)).freeze({ previousTarget: targetOf(reviewed, 'staged') });

    expect(outcome).toMatchObject({
      kind: 'frozen',
      changedPaths: ['src/a.ts'],
      target: { kind: 'fix-diff', projection: 'staged' },
    });
    const staged = await freezeCurrentChanges(repository, { worktree, projection: 'staged' });
    expect(outcome.kind === 'frozen' ? outcome.target.candidateTree : '').toBe(staged.candidateTree);
  });

  it('keeps reading the worktree for a lineage that was not staged', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    const reviewed = await freezeCurrentChanges(repository, { worktree });
    write(worktree, 'src/a.ts', 'export const a = 3;\n');

    const outcome = await (await freezerFor(worktree)).freeze({ previousTarget: targetOf(reviewed) });

    expect(outcome).toMatchObject({ kind: 'frozen', changedPaths: ['src/a.ts'] });
    expect(outcome.kind === 'frozen' ? outcome.target : {}).not.toHaveProperty('projection');
  });
});
