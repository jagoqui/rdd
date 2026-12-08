import { parseAcknowledgeRequest } from '#review-acknowledge/domain/acknowledge-request/parse-acknowledge-request/parse-acknowledge-request.ts';

const valid = {
  lineage: 'review-abc',
  target: `sha256:${'a'.repeat(64)}`,
  expectedRevision: `sha256:${'b'.repeat(64)}`,
  token: 'c'.repeat(64),
};

describe('parseAcknowledgeRequest', () => {
  it('accepts the four exact values', () => {
    expect(parseAcknowledgeRequest(valid)).toEqual({ kind: 'valid', request: valid });
  });

  it.each([
    ['lineage', { lineage: undefined }],
    ['lineage', { lineage: '../escape' }],
    ['target', { target: undefined }],
    ['target', { target: 'sha256:abc' }],
    ['expected-revision', { expectedRevision: undefined }],
    ['expected-revision', { expectedRevision: `sha256:${'B'.repeat(64)}` }],
    ['token', { token: undefined }],
    ['token', { token: 'c'.repeat(63) }],
    ['token', { token: `${'c'.repeat(63)}g` }],
  ])('names the %s field when it is missing or malformed', (field, override) => {
    expect(parseAcknowledgeRequest({ ...valid, ...override })).toEqual({ kind: 'invalid', field });
  });
});
