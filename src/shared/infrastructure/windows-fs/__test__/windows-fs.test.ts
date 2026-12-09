import {
  isAccessDenied,
  isDirectorySyncUnsupported,
  isNameTaken,
  RETRYING_REMOVE,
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
