import { hasErrorCode } from '#shared/infrastructure/has-error-code/has-error-code.ts';

// Windows reports a file that is open elsewhere or pending deletion as EPERM, EACCES or EBUSY, where POSIX would say
// EEXIST or simply unlink it. EEXIST and EBUSY always mean "someone holds it right now".
export const isNameTaken = (error: unknown, platform: NodeJS.Platform = process.platform): boolean =>
  hasErrorCode(error, ['EEXIST']) || (platform === 'win32' && hasErrorCode(error, ['EBUSY']));

// EPERM and EACCES are ambiguous: the same codes also report a real permission failure on the directory. The caller
// tells them apart by looking at the name (see createExclusiveFile); on POSIX they are always real failures.
export const isAccessDenied = (error: unknown, platform: NodeJS.Platform = process.platform): boolean =>
  platform === 'win32' && hasErrorCode(error, ['EPERM', 'EACCES']);

// A directory cannot be opened for fsync on Windows (EISDIR, EPERM or EACCES); NTFS journals metadata, so the
// directory sync is skipped there. Any other platform keeps its error.
const DIRECTORY_OPEN_CODES: ReadonlyArray<string> = ['EISDIR', 'EPERM', 'EACCES', 'EINVAL'];

export const isDirectorySyncUnsupported = (error: unknown, platform: NodeJS.Platform = process.platform): boolean =>
  platform === 'win32' && hasErrorCode(error, DIRECTORY_OPEN_CODES);

// A reader that still holds the file makes a Windows delete fail with EBUSY or EPERM for a moment; Node retries those.
export const RETRYING_REMOVE = { force: true, maxRetries: 5, retryDelay: 40 } as const;
