import { loadFileChanges } from '#review-capture/application/context/load-file-changes/load-file-changes.ts';
import { readChangedLineIndex } from '#review-capture/application/context/read-changed-line-index/read-changed-line-index.ts';
import { createTarget } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { buildChangedLineIndex } from '#review-capture/domain/changed-line/build-changed-line-index/build-changed-line-index.ts';
import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';
import { createAdded } from '#review-capture/domain/patch/patch.mock.ts';

vi.mock('#review-capture/application/context/load-file-changes/load-file-changes.ts');
vi.mock('#review-capture/domain/changed-line/build-changed-line-index/build-changed-line-index.ts');

const ports = { trees: { readChangedEntries: vi.fn(), readBlob: vi.fn() } };

describe('readChangedLineIndex', () => {
  it('indexes the changes loaded for the target', async () => {
    const changes = [createAdded()];
    const index: ChangedLineIndex = { addedLines: vi.fn(), lineCount: vi.fn(), isDegraded: vi.fn() };
    const target = createTarget();
    vi.mocked(loadFileChanges).mockResolvedValue(changes);
    vi.mocked(buildChangedLineIndex).mockReturnValue(index);

    await expect(readChangedLineIndex(ports, target)).resolves.toBe(index);
    expect(loadFileChanges).toHaveBeenCalledWith(ports, target);
    expect(buildChangedLineIndex).toHaveBeenCalledWith(changes);
  });

  it('lets a failed read reject', async () => {
    vi.mocked(loadFileChanges).mockRejectedValue(new Error('gone'));

    await expect(readChangedLineIndex(ports, createTarget())).rejects.toThrow('gone');
  });
});
