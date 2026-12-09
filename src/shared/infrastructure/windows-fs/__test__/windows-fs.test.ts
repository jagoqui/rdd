import {
  isAccessDenied,
  isDirectorySyncUnsupported,
  isNameTaken,
  RETRYING_REMOVE,
  renameReplacing,
} from '#shared/infrastructure/windows-fs/windows-fs.ts';

const failure = (code: string): Error => Object.assign(new Error(code), { code });

describe('isNameTaken', () => {
  it('treats EEXIST as a taken name on every platform', () => {
    expect(isNameTaken(failure('EEXIST'), 'linux')).toBe(true);
    expect(isNameTaken(failure('EEXIST'), 'win32')).toBe(true);
  });

  it('treats EBUSY as a taken name only on Windows', () => {
    expect(isNameTaken(failure('EBUSY'), 'win32')).toBe(true);
    expect(isNameTaken(failure('EBUSY'), 'linux')).toBe(false);
  });

  it('never hides other failures or non-errors', () => {
    expect(isNameTaken(failure('ENOENT'), 'win32')).toBe(false);
    expect(isNameTaken('EEXIST', 'win32')).toBe(false);
  });

  it('reads the running platform by default', () => {
    expect(isNameTaken(failure('EEXIST'))).toBe(true);
  });
});

describe('isAccessDenied', () => {
  it.each(['EPERM', 'EACCES'])('reports %s only on Windows', (code) => {
    expect(isAccessDenied(failure(code), 'win32')).toBe(true);
    expect(isAccessDenied(failure(code), 'linux')).toBe(false);
    expect(isAccessDenied(failure(code), 'darwin')).toBe(false);
  });

  it('ignores other codes and non-errors', () => {
    expect(isAccessDenied(failure('EBUSY'), 'win32')).toBe(false);
    expect(isAccessDenied('EPERM', 'win32')).toBe(false);
  });

  it('reads the running platform by default', () => {
    expect(isAccessDenied(failure('EPERM'))).toBe(process.platform === 'win32');
  });
});

describe('isDirectorySyncUnsupported', () => {
  it.each(['EISDIR', 'EPERM', 'EACCES', 'EINVAL'])('skips %s on Windows only', (code) => {
    expect(isDirectorySyncUnsupported(failure(code), 'win32')).toBe(true);
    expect(isDirectorySyncUnsupported(failure(code), 'linux')).toBe(false);
  });

  it('keeps ENOENT and unknown values as failures', () => {
    expect(isDirectorySyncUnsupported(failure('ENOENT'), 'win32')).toBe(false);
    expect(isDirectorySyncUnsupported(undefined, 'win32')).toBe(false);
  });

  it('reads the running platform by default', () => {
    expect(isDirectorySyncUnsupported(failure('EISDIR'))).toBe(process.platform === 'win32');
  });
});

describe('RETRYING_REMOVE', () => {
  it('forces the removal and retries a briefly busy file', () => {
    expect(RETRYING_REMOVE).toEqual({ force: true, maxRetries: 5, retryDelay: 40 });
  });
});

describe('renameReplacing', () => {
  const noWait = async (): Promise<void> => undefined;

  it('renames once when nothing holds the destination', async () => {
    const rename = vi.fn().mockResolvedValue(undefined);

    await renameReplacing(rename, 'a', 'b', 'win32', noWait);

    expect(rename).toHaveBeenCalledTimes(1);
    expect(rename).toHaveBeenCalledWith('a', 'b');
  });

  it.each(['EPERM', 'EACCES', 'EBUSY'])('retries %s on Windows until the destination is released', async (code) => {
    const rename = vi
      .fn()
      .mockRejectedValueOnce(failure(code))
      .mockRejectedValueOnce(failure(code))
      .mockResolvedValue(undefined);

    await renameReplacing(rename, 'a', 'b', 'win32', noWait);

    expect(rename).toHaveBeenCalledTimes(3);
  });

  it('gives up with the original error once the attempts run out', async () => {
    const held = failure('EPERM');
    const rename = vi.fn().mockRejectedValue(held);

    await expect(renameReplacing(rename, 'a', 'b', 'win32', noWait)).rejects.toBe(held);
    expect(rename).toHaveBeenCalledTimes(6);
  });

  it('does not retry other failures on Windows', async () => {
    const rename = vi.fn().mockRejectedValue(failure('ENOSPC'));

    await expect(renameReplacing(rename, 'a', 'b', 'win32', noWait)).rejects.toThrow('ENOSPC');
    expect(rename).toHaveBeenCalledTimes(1);
  });

  it('never retries on POSIX, where a rename over an open file just works or really fails', async () => {
    const rename = vi.fn().mockRejectedValue(failure('EPERM'));

    await expect(renameReplacing(rename, 'a', 'b', 'linux', noWait)).rejects.toThrow('EPERM');
    expect(rename).toHaveBeenCalledTimes(1);
  });

  it('waits on the real clock between attempts when no pause is injected', async () => {
    const rename = vi.fn().mockRejectedValueOnce(failure('EBUSY')).mockResolvedValue(undefined);

    await renameReplacing(rename, 'a', 'b', 'win32');

    expect(rename).toHaveBeenCalledTimes(2);
  });
});
