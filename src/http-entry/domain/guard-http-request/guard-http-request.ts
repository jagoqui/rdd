import { timingSafeEqual } from 'node:crypto';

import { BEARER_PREFIX, MCP_PATH } from '#http-entry/domain/guard-http-request/guard-http-request.constants.ts';
import type {
  HttpGuardPolicy,
  HttpGuardVerdict,
  HttpRequestFacts,
} from '#http-entry/domain/guard-http-request/guard-http-request.model.ts';

const ALLOWED: HttpGuardVerdict = { allowed: true };

// `host:port` or `[::1]:port` to the bare hostname; an unparsable value yields undefined and is refused.
const hostnameOf = (hostHeader: string): string | undefined => {
  try {
    return new URL(`http://${hostHeader}`).hostname;
  } catch {
    return undefined;
  }
};

const originHostname = (origin: string): string | undefined => {
  try {
    return new URL(origin).hostname;
  } catch {
    return undefined;
  }
};

const sameSecret = (given: string, expected: string): boolean => {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

const hostnameAllowed = (hostname: string | undefined, policy: HttpGuardPolicy): boolean =>
  hostname !== undefined && policy.allowedHostnames.has(hostname);

const tokenAccepted = (authorization: string | undefined, token: string | undefined): boolean =>
  token === undefined ||
  (authorization?.startsWith(BEARER_PREFIX) === true && sameSecret(authorization.slice(BEARER_PREFIX.length), token));

// Stateless entry: one POST route, no GET stream and no session delete. The checks run before any body is read.
export const guardHttpRequest = (facts: HttpRequestFacts, policy: HttpGuardPolicy): HttpGuardVerdict => {
  if (facts.path !== MCP_PATH) {
    return { allowed: false, status: 404 };
  }
  if (facts.method !== 'POST') {
    return { allowed: false, status: 405, allow: 'POST' };
  }
  if (!hostnameAllowed(facts.host === undefined ? undefined : hostnameOf(facts.host), policy)) {
    return { allowed: false, status: 403 };
  }
  if (facts.origin !== undefined && !hostnameAllowed(originHostname(facts.origin), policy)) {
    return { allowed: false, status: 403 };
  }
  return tokenAccepted(facts.authorization, policy.bearerToken) ? ALLOWED : { allowed: false, status: 401 };
};
