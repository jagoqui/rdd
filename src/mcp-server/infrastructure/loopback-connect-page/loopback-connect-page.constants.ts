export const LOOPBACK_ADDRESS = '127.0.0.1';
export const CONNECT_PATH_PREFIX = '/connect/';
export const MAX_BODY_BYTES = 8 * 1024;
export const PAGE_LIFETIME_MS = 5 * 60 * 1000;
export const KEY_FIELD = 'key';

export const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'none'; form-action 'self'; style-src 'unsafe-inline'",
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Type': 'text/html; charset=utf-8',
  Connection: 'close',
} as const;

export const FAILURE_MESSAGES = {
  unsupported_platform:
    'This operating system has no supported keychain command, so nothing was stored. Set RDD_REVIEWER_API_KEY in the environment of the MCP server instead.',
  keychain_unavailable:
    'The operating system keychain could not be reached, so nothing was stored. Check that it is available and try again.',
  secret_not_storable:
    'That key cannot be stored in the keychain, so nothing was stored. A key has no spaces, quotes, backslashes or non-printable characters.',
} as const;
