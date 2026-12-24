import { parseReopenRequest } from '#review-reopen-results/domain/reopen-request/parse-reopen-request/parse-reopen-request.ts';
import type { RawReopenRequest } from '#review-reopen-results/domain/reopen-request/reopen-request.model.ts';

const DIGEST = `sha256:${'a'.repeat(64)}`;
const base: RawReopenRequest = {
  lineage: 'review-one',
  expectedRevision: DIGEST,
  target: DIGEST,
  reason: ' reviewers saw the wrong input ',
  actor: ' maintainer ',
  quarantineLens: 'risk\0reliability',
  maintainerAuthorization: 'signed',
};

describe('parseReopenRequest', () => {
  it('trims the one-line text and keeps the lenses in the order given', () => {
    expect(parseReopenRequest(base)).toEqual({
      kind: 'valid',
      request: {
        lineage: 'review-one',
        expectedRevision: DIGEST,
        target: DIGEST,
        reason: 'reviewers saw the wrong input',
        actor: 'maintainer',
        quarantineLenses: ['risk', 'reliability'],
        prepare: false,
        maintainerAuthorization: 'signed',
      },
    });
  });

  it('accepts a preview that carries no authorization', () => {
    const { maintainerAuthorization: _omitted, ...preview } = base;

    expect(parseReopenRequest({ ...preview, prepare: 'true' })).toMatchObject({
      kind: 'valid',
      request: { prepare: true, maintainerAuthorization: '' },
    });
  });

  it.each([
    ['lineage', { lineage: 'Not A Lineage' }],
    ['lineage', { lineage: undefined }],
    ['lineage', { lineage: `a${'b'.repeat(128)}` }],
    ['expected-revision', { expectedRevision: 'sha256:short' }],
    ['expected-revision', { expectedRevision: undefined }],
    ['target', { target: 'main' }],
    ['reason', { reason: '   ' }],
    ['reason', { reason: 'two\nlines' }],
    ['reason', { reason: undefined }],
    ['reason', { reason: 'r'.repeat(257) }],
    ['actor', { actor: '' }],
    ['quarantine-lens', { quarantineLens: undefined }],
    ['quarantine-lens', { quarantineLens: 'risk\0risk' }],
    ['quarantine-lens', { quarantineLens: 'risk\0speed' }],
    ['maintainer-authorization', { maintainerAuthorization: undefined }],
    ['maintainer-authorization', { prepare: 'true' }],
  ] as const)('refuses a request whose %s is malformed', (field, override) => {
    expect(parseReopenRequest({ ...base, ...override })).toEqual({ kind: 'invalid', field });
  });
});
