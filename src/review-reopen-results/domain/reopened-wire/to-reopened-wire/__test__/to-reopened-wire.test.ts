import {
  toPreparedWire,
  toReopenedWire,
} from '#review-reopen-results/domain/reopened-wire/to-reopened-wire/to-reopened-wire.ts';

const removed = [
  { role: 'lens', lens: 'risk', order: 0, subjectHash: 's', artifactDigest: 'a', resultHash: 'r' },
  { role: 'refuter', order: 1, subjectHash: 's2', artifactDigest: 'a2', resultHash: 'r2' },
];
const wireRemoved = [
  { role: 'lens', lens: 'risk', selected_order: 0, subject_hash: 's', artifact_digest: 'a', result_hash: 'r' },
  { role: 'refuter', selected_order: 1, subject_hash: 's2', artifact_digest: 'a2', result_hash: 'r2' },
];

describe('reopened wire', () => {
  it('answers a preview with the authorization to sign and what it would remove', () => {
    expect(toPreparedWire('text', removed)).toEqual({
      schema: 'rdd.review-result-reopened/v1',
      operation: 'review/reopen-results',
      prepared: true,
      plan: { required_maintainer_authorization: 'text', removed: wireRemoved },
    });
  });

  it('answers an apply with the revisions it moved between and whether it replayed', () => {
    expect(
      toReopenedWire(
        { lineage: 'review-one', previousRevision: 'p', revision: 'n', status: 'reviewing' },
        removed,
        true,
      ),
    ).toEqual({
      schema: 'rdd.review-result-reopened/v1',
      operation: 'review/reopen-results',
      prepared: false,
      record: {
        lineage_id: 'review-one',
        previous_revision: 'p',
        revision: 'n',
        state: 'reviewing',
        removed: wireRemoved,
        replayed: true,
      },
    });
  });
});
