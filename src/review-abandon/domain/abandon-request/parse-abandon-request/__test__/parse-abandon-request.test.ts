import { parseAbandonRequest } from '#review-abandon/domain/abandon-request/parse-abandon-request/parse-abandon-request.ts';

const valid = {
  lineage: 'review-abc',
  expectedRevision: `sha256:${'b'.repeat(64)}`,
  reason: 'operator_disposition',
  actor: 'maintainer',
  maintainerAuthorization: 'binding',
};

describe('parseAbandonRequest', () => {
  it('accepts the exact values and trims the actor', () => {
    expect(parseAbandonRequest({ ...valid, actor: '  maintainer  ' })).toEqual({ kind: 'valid', request: valid });
    expect(parseAbandonRequest({ ...valid, reason: 'retired_schema' })).toMatchObject({ kind: 'valid' });
  });

  it('reads a missing authorization as empty so the use case can disclose the expected binding', () => {
    const { maintainerAuthorization: _omitted, ...withoutAuthorization } = valid;

    expect(parseAbandonRequest(withoutAuthorization)).toEqual({
      kind: 'valid',
      request: { ...valid, maintainerAuthorization: '' },
    });
  });

  it.each([
    ['lineage', { lineage: undefined }],
    ['lineage', { lineage: '../escape' }],
    ['lineage', { lineage: 'a'.repeat(129) }],
    ['expected-revision', { expectedRevision: undefined }],
    ['expected-revision', { expectedRevision: `sha256:${'B'.repeat(64)}` }],
    ['reason', { reason: undefined }],
    ['reason', { reason: 'because' }],
    ['actor', { actor: undefined }],
    ['actor', { actor: '   ' }],
    ['actor', { actor: 'two\nlines' }],
    ['actor', { actor: 'a'.repeat(201) }],
  ])('names the %s field when it is missing or malformed', (field, override) => {
    expect(parseAbandonRequest({ ...valid, ...override })).toEqual({ kind: 'invalid', field });
  });
});
