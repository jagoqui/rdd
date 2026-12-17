import type { ConnectorReference } from '#remote-connector/domain/connector-reference/connector-reference.model.ts';

const URL_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const WINDOWS_DRIVE_PATH = /^[A-Za-z]:[\\/]/;
const DRIVE_LETTER = /^[A-Za-z]:/;
const FILE_SCHEME = 'file:';
const ROOT_PATHNAME = '/';
const LOCAL_HOSTS: ReadonlySet<string> = new Set(['', 'localhost']);

// Absoluteness is decided by the platform that will load the module, the same one `pathToFileURL` uses: a string such
// as `C:/x.mjs` is a drive path on Windows and a name relative to the working directory everywhere else. On Windows a
// network path (`\\host\share`, `//host/share`, `\\?\C:\`) is refused, so code is never loaded from a share.
const isAbsolutePath = (value: string, platform: NodeJS.Platform): boolean =>
  platform === 'win32' ? WINDOWS_DRIVE_PATH.test(value) : value.startsWith('/');

const isFileUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === FILE_SCHEME && url.pathname !== ROOT_PATHNAME && LOCAL_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
};

// A connector module is code that runs with the server's rights, so it is named by where it is, never by a name that
// something else (the workspace, `node_modules`, the working directory) could answer.
export const parseConnectorReference = (value: string | undefined, platform: NodeJS.Platform): ConnectorReference => {
  const reference = value?.trim() ?? '';
  if (reference === '') {
    return { kind: 'absent' };
  }
  if (isAbsolutePath(reference, platform)) {
    return { kind: 'reference', location: reference, isUrl: false };
  }
  if (DRIVE_LETTER.test(reference) || !URL_SCHEME.test(reference)) {
    return { kind: 'invalid', reason: 'not_absolute', value: reference };
  }
  return isFileUrl(reference)
    ? { kind: 'reference', location: reference, isUrl: true }
    : { kind: 'invalid', reason: 'unsupported_url', value: reference };
};
