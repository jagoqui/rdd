import type { RefuterRequest } from '#review-capture/domain/refuter/refuter.model.ts';

export const REQUEST_HASH = `sha256:${'d'.repeat(64)}`;

export const createRefuterRequest = (overrides: Partial<RefuterRequest> = {}): RefuterRequest => ({
  schema: 'rdd.review-refuter-request/v1',
  requestHash: REQUEST_HASH,
  binding: {
    lineage: 'review-0123456789abcdef',
    revision: `sha256:${'b'.repeat(64)}`,
    targetIdentity: `sha256:${'c'.repeat(64)}`,
  },
  claims: [
    { id: 'R3-001', proof: 'src/a.ts:3 reads the stale value', claim: 'the value is stale' },
    { id: 'R3-002', proof: 'src/b.ts:9 skips the guard', claim: 'the guard is skipped' },
  ],
  ...overrides,
});
