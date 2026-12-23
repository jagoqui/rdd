import { parseRepairRequest } from '#review-repair/domain/repair-request/parse-repair-request/parse-repair-request.ts';
import type { RawRepairRequest } from '#review-repair/domain/repair-request/repair-request.model.ts';

const DIGEST = `sha256:${'a'.repeat(64)}`;
const NEXT = `sha256:${'b'.repeat(64)}`;
const raw: RawRepairRequest = {
  lineage: 'review-one',
  actor: ' maintainer ',
  reason: ' rejected correction ',
  planDigest: DIGEST,
  inventoryRevision: NEXT,
  maintainerAuthorization: 'signed text',
};

describe('parseRepairRequest', () => {
  it('reads a preflight from the lineage alone, ignoring every execution input', () => {
    expect(parseRepairRequest({ lineage: 'review-one', preflight: 'true' })).toEqual({
      kind: 'valid',
      request: { mode: 'preflight', lineage: 'review-one' },
    });
    expect(parseRepairRequest({ ...raw, actor: undefined, preflight: 'true' })).toMatchObject({ kind: 'valid' });
  });

  it('reads an execution with trimmed actor and reason and the signed text untouched', () => {
    expect(parseRepairRequest(raw)).toEqual({
      kind: 'valid',
      request: {
        mode: 'execute',
        lineage: 'review-one',
        actor: 'maintainer',
        reason: 'rejected correction',
        planDigest: DIGEST,
        inventoryRevision: NEXT,
        maintainerAuthorization: 'signed text',
      },
    });
  });

  it.each([undefined, '', 'Bad Id', `a${'-b'.repeat(70)}`])(
    'refuses the lineage %j, even for a preflight',
    (lineage) => {
      expect(parseRepairRequest({ ...raw, lineage })).toEqual({ kind: 'invalid', field: 'lineage' });
      expect(parseRepairRequest({ lineage, preflight: 'true' })).toEqual({ kind: 'invalid', field: 'lineage' });
    },
  );

  it.each([
    ['actor', { actor: undefined }],
    ['actor', { actor: '   ' }],
    ['actor', { actor: 'two\nlines' }],
    ['actor', { actor: 'x'.repeat(300) }],
    ['reason', { reason: undefined }],
    ['reason', { reason: 'two\r\nlines' }],
    ['plan-digest', { planDigest: undefined }],
    ['plan-digest', { planDigest: 'sha256:short' }],
    ['inventory-revision', { inventoryRevision: undefined }],
    ['inventory-revision', { inventoryRevision: DIGEST.toUpperCase() }],
    ['maintainer-authorization', { maintainerAuthorization: undefined }],
    ['maintainer-authorization', { maintainerAuthorization: '' }],
    ['maintainer-authorization', { maintainerAuthorization: 'x'.repeat(3000) }],
  ] as const)('refuses an execution whose %s is not valid', (field, override) => {
    expect(parseRepairRequest({ ...raw, ...override })).toEqual({ kind: 'invalid', field });
  });
});
