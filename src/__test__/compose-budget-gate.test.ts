import { createStartBudgetGate } from '#compose-budget-gate.ts';
import { readCandidateContext } from '#review-capture/application/context/read-candidate-context/read-candidate-context.ts';
import { createCandidateContext } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { createTreeReader } from '#review-capture/infrastructure/tree-reader/tree-reader.adapter.ts';
import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';

vi.mock('#review-capture/application/context/read-candidate-context/read-candidate-context.ts');
vi.mock('#review-capture/infrastructure/tree-reader/tree-reader.adapter.ts');

const objects: ObjectDatabase = { read: vi.fn(), readTree: vi.fn(), resolveRef: vi.fn(), write: vi.fn() };
const target = {
  kind: 'current-changes' as const,
  baseTree: 'b',
  candidateTree: 'c',
  identity: 'sha256:i',
  pathsDigest: 'sha256:d',
};

describe('createStartBudgetGate', () => {
  it('measures the candidate under the prompt budget minus the fixed prompt overhead', async () => {
    const trees = { readChangedEntries: vi.fn(), readBlob: vi.fn() };
    vi.mocked(createTreeReader).mockReturnValue(trees);
    vi.mocked(readCandidateContext).mockResolvedValue({ kind: 'ready', context: createCandidateContext() });

    await expect(createStartBudgetGate(objects).check(target)).resolves.toEqual({ kind: 'within' });
    expect(createTreeReader).toHaveBeenCalledWith(objects);
    expect(readCandidateContext).toHaveBeenCalledWith({ trees }, target, {
      promptBudgetBytes: 200 * 1024 - 16 * 1024,
      diffCapBytes: 4 * 1024 * 1024,
    });
  });

  it.each(['over_budget', 'unreadable'] as const)('reports a candidate that is %s', async (kind) => {
    vi.mocked(readCandidateContext).mockResolvedValue(
      kind === 'over_budget' ? { kind, bytes: 1 } : { kind, reason: 'x' },
    );

    await expect(createStartBudgetGate(objects).check(target)).resolves.toEqual({ kind });
  });
});
