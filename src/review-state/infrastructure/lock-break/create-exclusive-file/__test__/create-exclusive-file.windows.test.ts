import { promises as fsp } from 'node:fs';

import { createExclusiveFile } from '#review-state/infrastructure/lock-break/create-exclusive-file/create-exclusive-file.ts';

const failing = (code: string) => Object.assign(new Error(code), { code });

describe('createExclusiveFile when the filesystem reports a file held elsewhere', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('answers false for EBUSY on Windows, so the lock keeps polling', async () => {
    vi.spyOn(fsp, 'writeFile').mockRejectedValueOnce(failing('EBUSY'));

    await expect(createExclusiveFile('FILE', 'content', 'win32')).resolves.toBe(false);
  });

  it.each(['EPERM', 'EACCES'])('answers false for %s on Windows when the name is there', async (code) => {
    vi.spyOn(fsp, 'writeFile').mockRejectedValueOnce(failing(code));
    vi.spyOn(fsp, 'lstat').mockResolvedValueOnce(await fsp.lstat('.'));

    await expect(createExclusiveFile('FILE', 'content', 'win32')).resolves.toBe(false);
  });

  it.each(['EPERM', 'EACCES'])(
    'answers false for %s on Windows when even looking at the name is denied',
    async (code) => {
      vi.spyOn(fsp, 'writeFile').mockRejectedValueOnce(failing(code));
      vi.spyOn(fsp, 'lstat').mockRejectedValueOnce(failing(code));

      await expect(createExclusiveFile('FILE', 'content', 'win32')).resolves.toBe(false);
    },
  );

  it.each(['EPERM', 'EACCES'])('fails fast for %s on Windows when nothing is at the name', async (code) => {
    vi.spyOn(fsp, 'writeFile').mockRejectedValue(failing(code));
    vi.spyOn(fsp, 'lstat').mockRejectedValue(failing('ENOENT'));

    await expect(createExclusiveFile('FILE', 'content', 'win32')).rejects.toMatchObject({ code });
  });

  it('creates the file when the holder vanished between the denied create and the look', async () => {
    const write = vi.spyOn(fsp, 'writeFile').mockRejectedValueOnce(failing('EPERM')).mockResolvedValueOnce(undefined);
    vi.spyOn(fsp, 'lstat').mockRejectedValueOnce(failing('ENOENT'));

    await expect(createExclusiveFile('FILE', 'content', 'win32')).resolves.toBe(true);
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('answers false when the retry finds the name taken again', async () => {
    vi.spyOn(fsp, 'writeFile').mockRejectedValueOnce(failing('EPERM')).mockRejectedValueOnce(failing('EEXIST'));
    vi.spyOn(fsp, 'lstat').mockRejectedValueOnce(failing('ENOENT'));

    await expect(createExclusiveFile('FILE', 'content', 'win32')).resolves.toBe(false);
  });

  it('rethrows an unrelated failure of the retry as it is', async () => {
    vi.spyOn(fsp, 'writeFile').mockRejectedValueOnce(failing('EPERM')).mockRejectedValueOnce(failing('ENOSPC'));
    vi.spyOn(fsp, 'lstat').mockRejectedValueOnce(failing('ENOENT'));

    await expect(createExclusiveFile('FILE', 'content', 'win32')).rejects.toMatchObject({ code: 'ENOSPC' });
  });

  it('rethrows the same error on Linux and macOS, where it is a real permission failure', async () => {
    vi.spyOn(fsp, 'writeFile').mockRejectedValue(failing('EPERM'));

    await expect(createExclusiveFile('FILE', 'content', 'linux')).rejects.toMatchObject({ code: 'EPERM' });
    await expect(createExclusiveFile('FILE', 'content', 'darwin')).rejects.toMatchObject({ code: 'EPERM' });
  });
});
