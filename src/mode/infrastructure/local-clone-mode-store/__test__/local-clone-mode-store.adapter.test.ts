import { join } from 'node:path';

import { encodeOverrideRecord } from '#mode/domain/clone-override/encode-override-record/encode-override-record.ts';
import { createLocalCloneModeStore } from '#mode/infrastructure/local-clone-mode-store/local-clone-mode-store.adapter.ts';
import { locateModeDirectory } from '#mode/infrastructure/locate-mode-directory/locate-mode-directory.ts';
import { readCloneHead } from '#mode/infrastructure/read-clone-head/read-clone-head.ts';
import { createOverrideRecordFixture } from '#testing/mocks/override-record.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#mode/domain/clone-override/encode-override-record/encode-override-record.ts');
vi.mock('#mode/infrastructure/locate-mode-directory/locate-mode-directory.ts');
vi.mock('#mode/infrastructure/read-clone-head/read-clone-head.ts');

const DIR = '/c/rdd/review-mode/rar-authority/v1/rdd-mode';
const record = createOverrideRecordFixture({ generation: 7 });
const encoded = new Uint8Array([9]);

const createStore = () => {
  const fs = createRepositoryFsMock();
  const writer = { writeFileExclusive: vi.fn(async (_path: string, _data: Uint8Array) => true) };
  return { fs, writer, store: createLocalCloneModeStore({ fs, writer }) };
};

describe('createLocalCloneModeStore', () => {
  it('reads the head of the override directory of the worktree clone', async () => {
    const { fs, store } = createStore();
    vi.mocked(locateModeDirectory).mockResolvedValue(DIR);
    vi.mocked(readCloneHead).mockResolvedValue({ kind: 'empty' });

    await expect(store.readHead('/w')).resolves.toEqual({ kind: 'empty' });
    expect(locateModeDirectory).toHaveBeenCalledWith(fs, '/w');
    expect(readCloneHead).toHaveBeenCalledWith(fs, DIR);
  });

  it('reports a worktree outside any git repository', async () => {
    vi.mocked(locateModeDirectory).mockResolvedValue(undefined);

    await expect(createStore().store.readHead('/plain')).resolves.toEqual({ kind: 'no-repository' });
    expect(readCloneHead).not.toHaveBeenCalled();
  });

  it('publishes a generation as a new immutable file and reports whether it won', async () => {
    const { writer, store } = createStore();
    vi.mocked(locateModeDirectory).mockResolvedValue(DIR);
    vi.mocked(encodeOverrideRecord).mockReturnValue(encoded);
    writer.writeFileExclusive.mockResolvedValueOnce(false);

    await expect(store.publish('/w', record)).resolves.toBe(false);
    expect(encodeOverrideRecord).toHaveBeenCalledWith(record);
    expect(writer.writeFileExclusive).toHaveBeenCalledWith(join(DIR, 'gen-0000000007.json'), encoded);
  });

  it('refuses to publish outside a git repository', async () => {
    vi.mocked(locateModeDirectory).mockResolvedValue(undefined);

    await expect(createStore().store.publish('/plain', record)).rejects.toMatchObject({
      code: 'repository_layout_invalid',
    });
  });
});
