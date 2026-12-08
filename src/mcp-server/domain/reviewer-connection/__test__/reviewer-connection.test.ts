import { isMissingCredentialStop, withConnectUrl } from '#mcp-server/domain/reviewer-connection/reviewer-connection.ts';

const missing = {
  action: 'stop',
  reason_code: 'reviewer_backend_unavailable',
  stop: { description: 'd', reason: 'reviewer_credential_missing' },
};

describe('isMissingCredentialStop', () => {
  it('recognizes the stop for a missing credential', () => {
    expect(isMissingCredentialStop(missing)).toBe(true);
  });

  it.each([
    ['another action', { ...missing, action: 'created' }],
    ['another reason code', { ...missing, reason_code: 'rdd_disabled' }],
    ['another backend reason', { ...missing, stop: { reason: 'reviewer_model_missing' } }],
    ['a stop without a reason', { ...missing, stop: { description: 'd' } }],
    ['a stop that is not an object', { ...missing, stop: 'text' }],
    ['a null stop', { ...missing, stop: null }],
    ['no stop', { action: 'stop', reason_code: 'reviewer_backend_unavailable' }],
    ['an empty body', {}],
  ])('rejects %s', (_name, body) => {
    expect(isMissingCredentialStop(body)).toBe(false);
  });
});

describe('withConnectUrl', () => {
  it('adds the link to the stop and keeps everything else', () => {
    if (!isMissingCredentialStop(missing)) {
      throw new TypeError('fixture is a missing-credential stop');
    }

    expect(withConnectUrl(missing, 'http://127.0.0.1:1/connect/t')).toEqual({
      ...missing,
      stop: { ...missing.stop, connect_url: 'http://127.0.0.1:1/connect/t' },
    });
    expect(missing.stop).not.toHaveProperty('connect_url');
  });
});
