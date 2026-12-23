import type { RepairPlan } from '#review-repair/domain/plan-repair/plan-repair.model.ts';
import {
  toPreflightWire,
  toRepairedWire,
} from '#review-repair/domain/repaired-wire/to-repaired-wire/to-repaired-wire.ts';

const plan: RepairPlan = {
  repository: '/repo',
  lineage: 'l-1',
  expectedRevision: 'sha256:rev',
  inventoryRevision: 'sha256:inv',
  digest: 'sha256:plan',
  verdict: { order: 3, subjectHash: 's', artifactDigest: 'a', resultHash: 'r' },
};

describe('toPreflightWire', () => {
  it('publishes the plan and the text to sign with the actor and reason left as placeholders', () => {
    const wire = toPreflightWire(plan);

    expect(wire).toMatchObject({
      schema: 'rdd.review-repaired/v1',
      operation: 'review/repair',
      mode: 'preflight',
      plan: {
        anomaly_class: 'rejected_targeted_validator_terminal',
        lineage_id: 'l-1',
        repository: '/repo',
        plan_digest: 'sha256:plan',
        authority_inventory_revision: 'sha256:inv',
        retained_verdict: { order: 3, subject_hash: 's', artifact_digest: 'a', result_hash: 'r' },
      },
    });
    expect(wire.plan?.authorization_template).toContain('\nactor=<actor>\nreason=<reason>');
    expect(wire.record).toBeUndefined();
  });
});

describe('toRepairedWire', () => {
  it('reports the committed proof and whether it replayed', () => {
    const proof = { authorizationSha256: 'sha256:auth', quarantinePath: '/q/repair-l-1-x' };

    expect(toRepairedWire(plan, proof, false)).toEqual({
      schema: 'rdd.review-repaired/v1',
      operation: 'review/repair',
      mode: 'execute',
      record: {
        status: 'committed',
        lineage_id: 'l-1',
        anomaly_class: 'rejected_targeted_validator_terminal',
        plan_digest: 'sha256:plan',
        authority_inventory_revision: 'sha256:inv',
        authorization_sha256: 'sha256:auth',
        quarantine_path: '/q/repair-l-1-x',
        retained_verdict: { order: 3, subject_hash: 's', artifact_digest: 'a', result_hash: 'r' },
        replayed: false,
      },
    });
    expect(toRepairedWire(plan, proof, true).record?.replayed).toBe(true);
  });
});
