import { join } from 'node:path';

import { decodeOverrideRecord } from '#mode/domain/clone-override/decode-override-record/decode-override-record.ts';
import { readCloneHead } from '#mode/infrastructure/read-clone-head/read-clone-head.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createOverrideRecordFixture } from '#testing/mocks/override-record.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#mode/domain/clone-override/decode-override-record/decode-override-record.ts');

const DIR = '/c/rdd/review-mode/rar-authority/v1/rdd-mode';
const HEAD_PATH = join(DIR, 'gen-0000000012.json');
const bytes = new Uint8Array([1]);
const directory = { stats: { [DIR]: createFileStat({ kind: 'directory' }) } };

describe('readCloneHead', () => {
  it('is empty when the override directory does not exist yet', async () => {
    await expect(readCloneHead(createRepositoryFsMock(), DIR)).resolves.toEqual({ kind: 'empty' });
  });

  it('is empty when the directory holds no generation file', async () => {
    const fs = createRepositoryFsMock({ ...directory, directories: { [DIR]: ['asked.json', 'LOCK', '.tmp-1'] } });

    await expect(readCloneHead(fs, DIR)).resolves.toEqual({ kind: 'empty' });
  });

  it('decodes the highest generation, ignoring other names', async () => {
    const record = createOverrideRecordFixture({ generation: 12 });
    vi.mocked(decodeOverrideRecord).mockReturnValue(record);
    const fs = createRepositoryFsMock({
      ...directory,
      directories: { [DIR]: ['gen-0000000003.json', 'gen-0000000012.json', 'asked.json', 'gen-0000000009.json'] },
      files: { [HEAD_PATH]: bytes },
    });

    await expect(readCloneHead(fs, DIR)).resolves.toEqual({ kind: 'record', record });
    expect(decodeOverrideRecord).toHaveBeenCalledWith(bytes, 12);
  });

  it('reports a head that does not decode as corrupt at its generation', async () => {
    vi.mocked(decodeOverrideRecord).mockReturnValue(undefined);
    const fs = createRepositoryFsMock({
      ...directory,
      directories: { [DIR]: ['gen-0000000012.json'] },
      files: { [HEAD_PATH]: bytes },
    });

    await expect(readCloneHead(fs, DIR)).resolves.toEqual({ kind: 'corrupt', generation: 12 });
  });
});
