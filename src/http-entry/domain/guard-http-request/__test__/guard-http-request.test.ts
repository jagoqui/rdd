import type { HttpRequestFacts } from '#http-entry/domain/guard-http-request/guard-http-request.model.ts';
import { guardHttpRequest } from '#http-entry/domain/guard-http-request/guard-http-request.ts';

const policy = { allowedHostnames: new Set(['127.0.0.1', 'localhost']), bearerToken: undefined };
const request = (overrides: Partial<HttpRequestFacts> = {}): HttpRequestFacts => ({
  method: 'POST',
  path: '/mcp',
  host: '127.0.0.1:7777',
  origin: undefined,
  authorization: undefined,
  ...overrides,
});

describe('guardHttpRequest', () => {
  it('allows a POST to /mcp addressed to a loopback host', () => {
    expect(guardHttpRequest(request(), policy)).toEqual({ allowed: true });
  });

  it('answers 404 for any other path', () => {
    expect(guardHttpRequest(request({ path: '/other' }), policy)).toEqual({ allowed: false, status: 404 });
  });

  it.each(['GET', 'DELETE', undefined])(
    'answers 405 with Allow: POST for %s (no session stream in stateless mode)',
    (method) => {
      expect(guardHttpRequest(request({ method }), policy)).toEqual({ allowed: false, status: 405, allow: 'POST' });
    },
  );

  it.each([undefined, 'evil.example', 'evil.example:80', '[', '127.0.0.1.evil.example'])(
    'refuses the Host header %s as a DNS-rebinding attempt',
    (host) => {
      expect(guardHttpRequest(request({ host }), policy)).toEqual({ allowed: false, status: 403 });
    },
  );

  it('refuses a foreign or malformed Origin and accepts a loopback one', () => {
    expect(guardHttpRequest(request({ origin: 'https://evil.example' }), policy)).toEqual({
      allowed: false,
      status: 403,
    });
    expect(guardHttpRequest(request({ origin: 'not a url' }), policy)).toEqual({ allowed: false, status: 403 });
    expect(guardHttpRequest(request({ origin: 'http://localhost:3000' }), policy)).toEqual({ allowed: true });
  });

  describe('with a bearer token', () => {
    const secured = { ...policy, bearerToken: 'secret-token' };

    it('allows the exact token', () => {
      expect(guardHttpRequest(request({ authorization: 'Bearer secret-token' }), secured)).toEqual({ allowed: true });
    });

    it.each([undefined, 'Bearer wrong-token', 'Bearer secret-toke', 'secret-token', 'Basic secret-token'])(
      'answers 401 for %s',
      (authorization) => {
        expect(guardHttpRequest(request({ authorization }), secured)).toEqual({ allowed: false, status: 401 });
      },
    );
  });
});
