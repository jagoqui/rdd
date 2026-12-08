import {
  AUTHORITY_PREFIX,
  FORBIDDEN_URL_CHARACTERS,
  HTTP_PROTOCOL,
  HTTPS_PROTOCOL,
  LOOPBACK_HOSTNAMES,
  LOOPBACK_IPV4_PATTERN,
  TRAILING_SLASHES,
} from '#reviewer-backend/domain/reviewer-endpoint/reviewer-endpoint.constants.ts';
import type { NormalizedBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/reviewer-endpoint.model.ts';

const INVALID: NormalizedBaseUrl = { kind: 'invalid' };

const isLoopback = (hostname: string): boolean =>
  LOOPBACK_HOSTNAMES.includes(hostname) || LOOPBACK_IPV4_PATTERN.test(hostname);

const parseUrl = (raw: string): URL | undefined => {
  try {
    return new URL(raw);
  } catch {
    return undefined;
  }
};

const hasAcceptedTransport = (url: URL): boolean =>
  url.protocol === HTTPS_PROTOCOL || (url.protocol === HTTP_PROTOCOL && isLoopback(url.hostname));

const hasUserinfo = (url: URL): boolean => url.username !== '' || url.password !== '';

export const normalizeBaseUrl = (raw: string): NormalizedBaseUrl => {
  const trimmed = raw.trim();
  if (FORBIDDEN_URL_CHARACTERS.test(trimmed) || !AUTHORITY_PREFIX.test(trimmed)) {
    return INVALID;
  }
  const url = parseUrl(trimmed);
  if (url === undefined || hasUserinfo(url) || !hasAcceptedTransport(url)) {
    return INVALID;
  }
  const path = url.pathname.replace(TRAILING_SLASHES, '');
  return { kind: 'valid', baseUrl: `${url.protocol}//${url.host}${path}` };
};
