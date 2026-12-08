import { loadFileChanges } from '#review-capture/application/context/load-file-changes/load-file-changes.ts';
import { readCandidateContext } from '#review-capture/application/context/read-candidate-context/read-candidate-context.ts';
import { buildCandidateContext } from '#review-capture/domain/candidate-context/build-candidate-context/build-candidate-context.ts';
import { createTarget } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { createAdded } from '#review-capture/domain/patch/patch.mock.ts';

vi.mock('#review-capture/application/context/load-file-changes/load-file-changes.ts');
vi.mock('#review-capture/domain/candidate-context/build-candidate-context/build-candidate-context.ts');

const ports = { trees: { readChangedEntries: vi.fn(), readBlob: vi.fn() } };
const limits = { promptBudgetBytes: 10, diffCapBytes: 20 };

describe('readCandidateContext', () => {
  it('builds the context of the loaded changes under the limits', async () => {
    const changes = [createAdded()];
    const target = createTarget();
    vi.mocked(loadFileChanges).mockResolvedValue(changes);
    vi.mocked(buildCandidateContext).mockReturnValue({ kind: 'over_budget', bytes: 99 });

    await expect(readCandidateContext(ports, target, limits)).resolves.toEqual({ kind: 'over_budget', bytes: 99 });
    expect(buildCandidateContext).toHaveBeenCalledWith({ target, changes, limits });
  });

  it('reports the candidate as unreadable when a tree or a blob cannot be read', async () => {
    vi.mocked(loadFileChanges).mockRejectedValue(new Error('missing object'));

    await expect(readCandidateContext(ports, createTarget(), limits)).resolves.toEqual({
      kind: 'unreadable',
      reason: 'candidate_tree_unreadable',
    });
  });
});
