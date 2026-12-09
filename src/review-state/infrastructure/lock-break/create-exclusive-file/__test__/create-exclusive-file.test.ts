import { promises as fsp, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { sandbox } from '#review-state/infrastructure/file-store-lock/__test__/file-store-lock.harness.ts';
import { createExclusiveFile } from '#review-state/infrastructure/lock-break/create-exclusive-file/create-exclusive-file.ts';

afterAll(() => sandbox.cleanup());

describe('createExclusiveFile', () => {
  it('creates the file with its content and answers true', async () => {
    const path = join(sandbox.makeTempDir('rdd-exclusive-'), 'FILE');

    await expect(createExclusiveFile(path, 'content')).resolves.toBe(true);

    expect(readFileSync(path, 'utf8')).toBe('content');
  });

  it('leaves an existing file untouched and answers false', async () => {
    const path = join(sandbox.makeTempDir('rdd-exclusive-'), 'FILE');
    writeFileSync(path, 'first');

    await expect(createExclusiveFile(path, 'second')).resolves.toBe(false);

    expect(readFileSync(path, 'utf8')).toBe('first');
  });

  it('rethrows any other failure', async () => {
    const path = join(sandbox.makeTempDir('rdd-exclusive-'), 'missing-dir', 'FILE');

    await expect(createExclusiveFile(path, 'content')).rejects.toMatchObject({ code: 'ENOENT' });
  });

  describe('when the filesystem reports a file held elsewhere', () => {
    const held = () => Object.assign(new Error('held'), { code: 'EPERM' });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.each(['EPERM', 'EACCES', 'EBUSY'])(
      'answers false for %s on Windows, so the lock keeps polling',
      async (code) => {
        vi.spyOn(fsp, 'writeFile').mockRejectedValueOnce(Object.assign(new Error(code), { code }));

        await expect(createExclusiveFile('FILE', 'content', 'win32')).resolves.toBe(false);
      },
    );

    it('rethrows the same error on Linux and macOS, where it is a real permission failure', async () => {
      vi.spyOn(fsp, 'writeFile').mockRejectedValue(held());

      await expect(createExclusiveFile('FILE', 'content', 'linux')).rejects.toMatchObject({ code: 'EPERM' });
      await expect(createExclusiveFile('FILE', 'content', 'darwin')).rejects.toMatchObject({ code: 'EPERM' });
    });
  });
});
