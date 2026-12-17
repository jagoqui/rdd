import type { ConnectorReference } from '#remote-connector/domain/connector-reference/connector-reference.model.ts';

const WINDOWS_DRIVE_PATH = /^[A-Za-z]:[\\/]/;
const UNC_PATH = /^\\\\[^\\]/;
const URL_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const FILE_SCHEME = 'file:';
const ROOT_PATHNAME = '/';

const isAbsolutePath = (value: string): boolean =>
  value.startsWith('/') || WINDOWS_DRIVE_PATH.test(value) || UNC_PATH.test(value);

const isFileUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === FILE_SCHEME && url.pathname !== ROOT_PATHNAME;
  } catch {
    return false;
  }
};

// A connector module is code that runs with the server's rights, so it is named by where it is, never by a name that
// something else (the workspace, `node_modules`, the working directory) could answer.
export const parseConnectorReference = (value: string | undefined): ConnectorReference => {
  const reference = value?.trim() ?? '';
  if (reference === '') {
    return { kind: 'absent' };
  }
  if (isAbsolutePath(reference)) {
    return { kind: 'reference', location: reference, isUrl: false };
  }
  if (!URL_SCHEME.test(reference)) {
    return { kind: 'invalid', reason: 'not_absolute', value: reference };
  }
  return isFileUrl(reference)
    ? { kind: 'reference', location: reference, isUrl: true }
    : { kind: 'invalid', reason: 'unsupported_url', value: reference };
};
