export const HTTPS_PROTOCOL = 'https:';

export const HTTP_PROTOCOL = 'http:';

export const LOOPBACK_HOSTNAMES: ReadonlyArray<string> = ['localhost', '[::1]'];

export const LOOPBACK_IPV4_PATTERN = /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/u;

export const FORBIDDEN_URL_CHARACTERS = /[?#]/u;

export const TRAILING_SLASHES = /\/+$/u;

export const AUTHORITY_PREFIX = /^[a-z][a-z\d+.-]*:\/\/(?![/\\])/iu;
