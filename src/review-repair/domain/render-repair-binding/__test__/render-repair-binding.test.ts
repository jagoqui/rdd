import type { RepairPlan } from '#review-repair/domain/plan-repair/plan-repair.model.ts';
import {
  renderRepairBinding,
  sameAuthorization,
} from '#review-repair/domain/render-repair-binding/render-repair-binding.ts';

const plan: RepairPlan = {
  repository: '/repo',
  lineage: 'l-1',
  expectedRevision: 'sha256:rev',
  inventoryRevision: 'sha256:inv',
  digest: 'sha256:plan',
  verdict: { order: 3, subjectHash: 's', artifactDigest: 'a', resultHash: 'r' },
};

describe('renderRepairBinding', () => {
  it('renders eight LF-separated lines with no trailing newline', () => {
    const text = renderRepairBinding(plan, { actor: 'maintainer', reason: 'rejected correction' });

    expect(text.split('\n')).toEqual([
      'rdd.review-disposition-authorization/v1',
      'repository=/repo',
      'class=rejected_targeted_validator_terminal',
      'plan_digest=sha256:plan',
      'inventory_revision=sha256:inv',
      'lineage=l-1',
      'actor=maintainer',
      'reason=rejected correction',
    ]);
    expect(text.endsWith('\n')).toBe(false);
  });
});

describe('sameAuthorization', () => {
  it('accepts only identical text', () => {
    expect(sameAuthorization('abc', 'abc')).toBe(true);
    expect(sameAuthorization('abc', 'abd')).toBe(false);
    expect(sameAuthorization('abc', 'abcd')).toBe(false);
  });
});
