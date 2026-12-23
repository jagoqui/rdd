import {
  toPreflightWire,
  toRecoveredWire,
} from '#review-recover/domain/recovered-wire/to-recovered-wire/to-recovered-wire.ts';

const subject = {
  repository: '/repo',
  predecessorLineage: 'pred',
  predecessorRevision: 'sha256:r',
  successorLineage: 'succ',
  disposition: 'escalated' as const,
  targetIdentity: 'sha256:t',
};
const source = {
  lineage: 'succ',
  status: 'reviewing',
  revision: 'sha256:s',
  target: { identity: 'sha256:t' },
  recovery: {
    predecessorLineage: 'pred',
    predecessorRevision: 'sha256:r',
    disposition: 'escalated',
    authorizationSha256: 'f'.repeat(64),
    recoveredAt: '2026-12-23T00:00:00.000Z',
  },
};

describe('toPreflightWire', () => {
  it('publishes the plan with the text to sign, leaving the actor and the reason as placeholders', () => {
    expect(toPreflightWire(subject)).toEqual({
      schema: 'rdd.review-recovered/v1',
      operation: 'review/recover',
      mode: 'preflight',
      plan: {
        predecessor_lineage: 'pred',
        predecessor_revision: 'sha256:r',
        successor_lineage: 'succ',
        disposition: 'escalated',
        repository: '/repo',
        target_identity: 'sha256:t',
        authorization_template: expect.stringContaining('actor=<actor>\nreason=<reason>'),
      },
    });
  });
});

describe('toRecoveredWire', () => {
  it('reports the successor record, naming the workspace projection when none is stored', () => {
    expect(toRecoveredWire(source, false)).toEqual({
      schema: 'rdd.review-recovered/v1',
      operation: 'review/recover',
      mode: 'execute',
      record: {
        status: 'recovered',
        lineage_id: 'succ',
        state: 'reviewing',
        store_revision: 'sha256:s',
        predecessor_lineage: 'pred',
        predecessor_revision: 'sha256:r',
        disposition: 'escalated',
        projection: 'workspace',
        target_identity: 'sha256:t',
        authorization_sha256: 'f'.repeat(64),
        recovered_at: '2026-12-23T00:00:00.000Z',
        replayed: false,
      },
    });
  });

  it('names the staged projection and marks a replay', () => {
    expect(
      toRecoveredWire({ ...source, target: { identity: 'sha256:t', projection: 'staged' } }, true).record,
    ).toMatchObject({
      projection: 'staged',
      replayed: true,
    });
  });
});
