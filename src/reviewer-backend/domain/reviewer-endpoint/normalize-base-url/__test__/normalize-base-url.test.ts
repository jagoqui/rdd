import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';

const valid = (baseUrl: string) => ({ kind: 'valid', baseUrl });

describe('normalizeBaseUrl', () => {
  it.each([
    ['https://api.openai.com/v1', 'https://api.openai.com/v1'],
    ['https://api.openai.com/v1/', 'https://api.openai.com/v1'],
    ['https://api.openai.com/v1///', 'https://api.openai.com/v1'],
    ['https://API.OpenAI.com/V1', 'https://api.openai.com/V1'],
    ['  https://example.org:8443/openai/v1  ', 'https://example.org:8443/openai/v1'],
    ['https://example.org', 'https://example.org'],
    ['https://example.org/', 'https://example.org'],
    ['https://example.org:443/v1', 'https://example.org/v1'],
  ])('normalizes the public endpoint %j to %j', (raw, expected) => {
    expect(normalizeBaseUrl(raw)).toEqual(valid(expected));
  });

  it.each([
    ['http://localhost:11434/v1', 'http://localhost:11434/v1'],
    ['http://LOCALHOST/v1/', 'http://localhost/v1'],
    ['http://127.0.0.1:8000/v1', 'http://127.0.0.1:8000/v1'],
    ['http://127.1.2.3/v1', 'http://127.1.2.3/v1'],
    ['http://[::1]:8080/v1', 'http://[::1]:8080/v1'],
    ['https://localhost/v1', 'https://localhost/v1'],
  ])('accepts the loopback endpoint %j', (raw, expected) => {
    expect(normalizeBaseUrl(raw)).toEqual(valid(expected));
  });

  it.each([
    'http://api.openai.com/v1',
    'http://10.0.0.1/v1',
    'http://128.0.0.1/v1',
    'http://localhost.example.com/v1',
    'http://127.0.0.1.example.com/v1',
    'http://[::2]/v1',
    'http://0.0.0.0/v1',
  ])('refuses the plain http endpoint %j outside loopback', (raw) => {
    expect(normalizeBaseUrl(raw)).toEqual({ kind: 'invalid' });
  });

  it.each(['ftp://example.org/v1', 'file:///etc/passwd', 'ws://localhost/v1', 'javascript:alert(1)'])(
    'refuses the scheme of %j',
    (raw) => {
      expect(normalizeBaseUrl(raw)).toEqual({ kind: 'invalid' });
    },
  );

  it.each([
    'https://user@example.org/v1',
    'https://user:secret@example.org/v1',
    'https://:secret@example.org/v1',
    'http://user@localhost/v1',
  ])('refuses userinfo in %j', (raw) => {
    expect(normalizeBaseUrl(raw)).toEqual({ kind: 'invalid' });
  });

  it.each([
    'https://example.org/v1?key=1',
    'https://example.org/v1?',
    'https://example.org/v1#frag',
    'https://example.org/v1#',
    'https://example.org?x',
  ])('refuses the query or fragment in %j', (raw) => {
    expect(normalizeBaseUrl(raw)).toEqual({ kind: 'invalid' });
  });

  it.each([
    '',
    '   ',
    'not a url',
    'example.org/v1',
    '/v1',
    'https://',
    'https:///v1',
    'https:/example.org',
    'https:\\\\example.org',
    'https://\\example.org',
    'http://',
    'https://exa mple.org',
  ])('refuses the non-URL or empty host %j', (raw) => {
    expect(normalizeBaseUrl(raw)).toEqual({ kind: 'invalid' });
  });
});
