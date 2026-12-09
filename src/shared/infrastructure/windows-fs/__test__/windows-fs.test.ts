import {
  isCreateContention,
  isDirectorySyncUnsupported,
  RETRYING_REMOVE,
} from '#shared/infrastructure/windows-fs/windows-fs.ts';

const failure = (code: string): Error => Object.assign(new Error(code), { code });

describe('isCreateContention', () => {
  it('treats EEXIST as contention on every platform', () => {
    expect(isCreateContention(failure('EEXIST'), 'linux')).toBe(true);
    expect(isCreateContention(failure('EEXIST'), 'win32')).toBe(true);
  });

  it.each(['EPERM', 'EACCES', 'EBUSY'])('treats %s as contention only on Windows', (code) => {
    expect(isCreateContention(failure(code), 'win32')).toBe(true);
    expect(isCreateContention(failure(code), 'linux')).toBe(false);
    expect(isCreateContention(failure(code), 'darwin')).toBe(false);
  });

  it('never hides other failures or non-errors', () => {
    expect(isCreateContention(failure('ENOENT'), 'win32')).toBe(false);
    expect(isCreateContention('EPERM', 'win32')).toBe(false);
  });

  it('reads the running platform by default', () => {
    expect(isCreateContention(failure('EEXIST'))).toBe(true);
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
